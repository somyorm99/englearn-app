import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import type { Plan } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const QUOTA: Record<Plan, number> = {
  free: 10,
  pro: 100,
  max: 500,
}

function isMidnightPassed(resetAt: string): boolean {
  const reset = new Date(resetAt)
  const now = new Date()
  // Reset at 00:00 UTC (which is exactly 07:00 AM Thailand time)
  return (
    now.getUTCFullYear() > reset.getUTCFullYear() ||
    now.getUTCMonth() > reset.getUTCMonth() ||
    now.getUTCDate() > reset.getUTCDate()
  )
}

export async function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith('/api/translate')) {
    return NextResponse.next()
  }

  const userId = request.headers.get('x-user-id')

  // ── Guest (not logged in) — cookie-based limit ──────────
  if (!userId) {
    const GUEST_LIMIT = 3
    const guestCount = parseInt(request.cookies.get('gt')?.value || '0')

    if (guestCount >= GUEST_LIMIT) {
      return NextResponse.json(
        {
          error: 'guest_limit',
          message: 'คุณใช้ครบ 3 ครั้งแล้ว สมัครบัญชีฟรีเพื่อใช้ต่อได้อีก 10 ครั้ง/วัน',
          limit: GUEST_LIMIT,
          used: guestCount,
        },
        { status: 429 }
      )
    }

    // Allow through — translate route will set/increment the cookie
    const response = NextResponse.next()
    response.cookies.set('gt', String(guestCount + 1), {
      maxAge: 60 * 60 * 24, // reset after 24 hours
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
    })
    return response
  }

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
    // next reset is the next 00:00 UTC (which is exactly 07:00 AM Thailand time)
    const nextReset = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
    )

    return NextResponse.json(
      {
        error: 'quota_exceeded',
        message:
          plan === 'free'
            ? `คุณใช้ครบ ${quota} ครั้งแล้ววันนี้ อัปเกรดเป็น Pro เพื่อใช้ได้ 100 ครั้ง/วัน`
            : `คุณใช้ครบ ${quota} ครั้งแล้ววันนี้ กรุณารอรีเซ็ตพรุ่งนี้`,
        reset_at: nextReset.toISOString(),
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
