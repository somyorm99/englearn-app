import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const OMISE_SECRET_KEY = process.env.OMISE_SECRET_KEY

export async function POST(request: NextRequest) {
  try {
    const { userId, plan, amount } = await request.json()

    if (!userId || !plan || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!OMISE_SECRET_KEY) {
      return NextResponse.json({ error: 'System not configured for payments (Missing Omise Key)' }, { status: 500 })
    }

    // Convert THB to Satangs (e.g. 349 THB -> 34900 Satangs)
    const amountInSatangs = Math.round(amount * 100)

    // Call Omise API directly via REST to create a charge with a PromptPay source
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
        'source[type]': 'promptpay',
        'metadata[user_id]': userId,
        'metadata[plan]': plan,
      }).toString()
    })

    const data = await response.json()

    if (!response.ok) {
      console.error('Omise error:', data)
      return NextResponse.json({ error: data.message || 'Payment provider error' }, { status: 400 })
    }

    // Extract the QR Code download URI
    const qrCodeUrl = data.source?.scannable_code?.image?.download_uri
    if (!qrCodeUrl) {
      return NextResponse.json({ error: 'Failed to generate QR code' }, { status: 500 })
    }

    return NextResponse.json({ 
      success: true, 
      chargeId: data.id,
      qrCodeUrl: qrCodeUrl,
      expiresAt: data.expires_at // typically 24 hours
    })

  } catch (error) {
    console.error('PromptPay creation error:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
