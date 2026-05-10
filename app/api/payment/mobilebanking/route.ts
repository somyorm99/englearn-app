import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
const OMISE_SECRET_KEY = process.env.OMISE_SECRET_KEY

export async function POST(request: NextRequest) {
  try {
    const { userId, plan, amount, bank } = await request.json()

    if (!userId || !plan || !amount || !bank) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!OMISE_SECRET_KEY) {
      return NextResponse.json({ error: 'System not configured for payments' }, { status: 500 })
    }

    const amountInSatangs = Math.round(amount * 100)
    
    // Build return URL dynamically
    const protocol = request.headers.get('x-forwarded-proto') || 'http'
    const host = request.headers.get('host')
    const returnUri = `${protocol}://${host}/upgrade/success`

    const response = await fetch('https://api.omise.co/charges', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + Buffer.from(OMISE_SECRET_KEY + ':').toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
        'Omise-Version': '2019-05-29'
      },
      body: new URLSearchParams({
        'amount': amountInSatangs.toString(),
        'currency': 'thb',
        'source[type]': `mobile_banking_${bank}`,
        'return_uri': returnUri,
        'metadata[user_id]': userId,
        'metadata[plan]': plan,
      }).toString()
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('Omise mobile banking error:', data)
      return NextResponse.json({ error: data.message || 'Payment error' }, { status: 400 })
    }

    return NextResponse.json({ 
      success: true, 
      authorizeUri: data.authorize_uri 
    })

  } catch (error) {
    console.error('Mobile banking creation error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
