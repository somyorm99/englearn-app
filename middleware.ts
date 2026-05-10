import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import type { Plan } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const QUOTA: Record<Plan, number> = {
  free: 10,
  pro: 100,
  max: Infinity,
}

function isMidnightPassed(resetAt: string): boolean {
  const reset = new Date(resetAt)
  const now = new Date()
  const bangkokOffset = 7 * 60 * 60 * 1000
  const resetDay = new Date(reset.getTime() + bangkokOffset)
  const nowDay = new Date(now.getTime() + bangkokOffset)
  return (
    nowDay.getUTCFullYear() > resetDay.getUTCFullYear() ||
    nowDay.getUTCMonth() > resetDay.getUTCMonth() ||
    nowDay.getUTCDate() > resetDay.getUTCDate()
  )
}

export async function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith('/api/translate')) {
    return NextResponse.next()
  }

  const userId = request.headers.get('x-user-id')
  if (!userId) return NextResponse.next()

  const db = getSupabaseAdmin()

  const { data: user, error } = await db
    .from('users')
    .select('plan, usage_today, usage_reset_at, plan_expires_at')
    .eq('id', userId)
    .single()

  if (error || !user) return NextResponse.next()

  let plan = (user.plan as Plan) || 'free'

  // If plan is not free and has expired, downgrade to free
  if (plan !== 'free' && user.plan_expires_at) {
    if (new Date(user.plan_expires_at) < new Date()) {
      plan = 'free'
      // Asynchronously update DB
      db.from('users').update({ plan: 'free', plan_expires_at: null }).eq('id', userId).then()
    }
  }

  const quota = QUOTA[plan]

  let usageToday = user.usage_today
  if (isMidnightPassed(user.usage_reset_at)) {
    await db
      .from('users')
      .update({ usage_today: 0, usage_reset_at: new Date().toISOString() })
      .eq('id', userId)
    usageToday = 0
  }

  if (usageToday >= quota) {
    const now = new Date()
    const bangkokOffset = 7 * 60 * 60 * 1000
    const bangkokNow = new Date(now.getTime() + bangkokOffset)
    const nextMidnight = new Date(
      Date.UTC(
        bangkokNow.getUTCFullYear(),
        bangkokNow.getUTCMonth(),
        bangkokNow.getUTCDate() + 1,
        0, 0, 0
      ) - bangkokOffset
    )

    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message:
          plan === 'free'
            ? `คุณใช้ครบ ${quota} ครั้งแล้ววันนี้ อัปเกรดเป็น Pro เพื่อใช้ได้ 100 ครั้ง/วัน`
            : `คุณใช้ครบ ${quota} ครั้งแล้ววันนี้ กรุณารอรีเซ็ตพรุ่งนี้`,
        reset_at: nextMidnight.toISOString(),
        current_plan: plan,
        limit: quota,
      },
      { status: 429 }
    )
  }

  await db
    .from('users')
    .update({ usage_today: usageToday + 1 })
    .eq('id', userId)

  const response = NextResponse.next()
  response.headers.set('x-quota-used', String(usageToday + 1))
  response.headers.set('x-quota-limit', quota === Infinity ? 'unlimited' : String(quota))
  return response
}

export const config = {
  matcher: ['/api/translate'],
}
