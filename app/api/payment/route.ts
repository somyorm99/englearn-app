import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

const PLAN_PRICES: Record<string, { amount: number; name: string }> = {
  pro: { amount: 17900, name: 'EngLearn Pro' },
  max: { amount: 34900, name: 'EngLearn Max' },
}

// POST /api/payment — create a charge
export async function POST(request: NextRequest) {
  try {
    const { token, plan, userId, email } = await request.json()

    if (!token || !plan || !userId || !email) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const planConfig = PLAN_PRICES[plan]
    if (!planConfig) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const db = getSupabaseAdmin()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const OmiseModule = await import('omise') as any
    const OmiseLib = OmiseModule.default ?? OmiseModule
    const omise = OmiseLib({
      secretKey: process.env.OMISE_SECRET_KEY,
      omiseVersion: '2019-05-29',
    })

    const { data: userRow } = await db
      .from('users')
      .select('omise_customer_id')
      .eq('id', userId)
      .single()

    let customerId = userRow?.omise_customer_id
    if (!customerId) {
      const customer = await omise.customers.create({
        email,
        description: `EngLearn user ${userId}`,
        card: token,
      })
      customerId = customer.id
      await db
        .from('users')
        .update({ omise_customer_id: customerId })
        .eq('id', userId)
    } else {
      await omise.customers.update(customerId, { card: token })
    }

    const charge = await omise.charges.create({
      amount: planConfig.amount,
      currency: 'thb',
      customer: customerId,
      description: `${planConfig.name} — Monthly subscription`,
      metadata: { userId, plan },
    })

    if (charge.status !== 'successful') {
      return NextResponse.json(
        { error: `Payment ${charge.status}: ${charge.failure_message}` },
        { status: 402 }
      )
    }

    await db.from('users').update({ plan }).eq('id', userId)

    return NextResponse.json({ success: true, chargeId: charge.id, plan })
  } catch (error) {
    console.error('Payment error:', error)
    return NextResponse.json({ error: 'Payment processing failed' }, { status: 500 })
  }
}

// PUT /api/payment — Omise webhook handler
export async function PUT(request: NextRequest) {
  try {
    const event = await request.json()
    console.log('Omise webhook event:', event.key)

    if (event.key === 'charge.complete') {
      const charge = event.data
      const { userId, plan } = charge.metadata || {}

      if (charge.status === 'successful' && userId && plan) {
        await getSupabaseAdmin().from('users').update({ plan }).eq('id', userId)
        console.log(`Updated user ${userId} to plan ${plan}`)
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook failed' }, { status: 500 })
  }
}
