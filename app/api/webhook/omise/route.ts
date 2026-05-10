import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const event = await request.json()
    
    // Omise sends 'charge.complete' when a payment succeeds or fails.
    // We only care if the status is 'successful'.
    if (event.key === 'charge.complete' && event.data?.status === 'successful') {
      const charge = event.data
      
      // We attached these in the PromptPay creation API
      const userId = charge.metadata?.user_id
      const plan = charge.metadata?.plan
      
      if (userId && plan) {
        const expiresAt = new Date()
        expiresAt.setDate(expiresAt.getDate() + 30) // 30 days membership

        // Update user plan in our database
        const { error } = await getSupabaseAdmin()
          .from('users')
          .update({ plan: plan, plan_expires_at: expiresAt.toISOString() })
          .eq('id', userId)
          
        if (error) {
          console.error('Webhook failed to update user plan:', error)
          return NextResponse.json({ error: 'DB Update Failed' }, { status: 500 })
        }
        
        console.log(`[Webhook] User ${userId} successfully upgraded to ${plan}`)
      }
    }
    
    // Always return 200 OK to Omise so it doesn't retry
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
