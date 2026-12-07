import crypto from 'node:crypto'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim()
    if (!keySecret) {
      return NextResponse.json({ verified: false, error: 'Razorpay secret is not configured.' }, { status: 503 })
    }

    const body = (await req.json()) as {
      razorpay_order_id?: string
      razorpay_payment_id?: string
      razorpay_signature?: string
    }

    const orderId = body.razorpay_order_id?.trim()
    const paymentId = body.razorpay_payment_id?.trim()
    const signature = body.razorpay_signature?.trim()

    if (!orderId || !paymentId || !signature) {
      return NextResponse.json({ verified: false, error: 'Incomplete Razorpay payment response.' }, { status: 400 })
    }

    const expected = crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex')
    const expectedBuf = Buffer.from(expected, 'utf8')
    const signatureBuf = Buffer.from(signature, 'utf8')

    const valid = expectedBuf.length === signatureBuf.length && crypto.timingSafeEqual(expectedBuf, signatureBuf)
    if (!valid) {
      return NextResponse.json({ verified: false, error: 'Invalid Razorpay payment signature.' }, { status: 400 })
    }

    return NextResponse.json({ verified: true, orderId, paymentId })
  } catch (err) {
    return NextResponse.json(
      { verified: false, error: err instanceof Error ? err.message : 'Payment verification failed.' },
      { status: 500 },
    )
  }
}
