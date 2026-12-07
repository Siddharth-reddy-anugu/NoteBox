import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID)?.trim()
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()

    if (!keyId || !keySecret || keyId.includes('your-razorpay')) {
      return NextResponse.json(
        {
          configured: false,
          error: 'Razorpay test keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment.',
        },
        { status: 503 },
      )
    }

    const body = (await req.json()) as { amount?: number; currency?: string; receipt?: string }
    const rawAmount = Number(body.amount ?? 0)
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount.' }, { status: 400 })
    }

    const currency = (body.currency || process.env.RAZORPAY_CURRENCY || 'INR').trim().toUpperCase()
    const amountSubunits = Math.max(100, Math.round(rawAmount * 100))
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64')

    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountSubunits,
        currency,
        receipt: (body.receipt || `nb_${Date.now()}`).slice(0, 40),
      }),
    })

    const data = (await rzpRes.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } }
    if (!rzpRes.ok || !data.id) {
      return NextResponse.json(
        { error: data.error?.description || 'Failed to create Razorpay order.' },
        { status: 502 },
      )
    }

    return NextResponse.json({
      configured: true,
      keyId,
      orderId: data.id,
      amount: data.amount ?? amountSubunits,
      currency: data.currency ?? currency,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to start Razorpay checkout.' },
      { status: 500 },
    )
  }
}
