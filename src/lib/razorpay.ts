interface RazorpaySuccessPayload {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

interface RazorpayFailurePayload {
  error?: { description?: string }
}

interface RazorpayInstance {
  open: () => void
  on: (event: 'payment.failed', cb: (resp: RazorpayFailurePayload) => void) => void
}

interface RazorpayOptions {
  key: string
  amount: number
  currency: string
  name: string
  description: string
  order_id: string
  prefill?: {
    name?: string
    email?: string
    contact?: string
  }
  theme?: { color?: string }
  handler: (response: RazorpaySuccessPayload) => void
  modal?: { ondismiss?: () => void }
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance
  }
}

let scriptPromise: Promise<void> | null = null

function loadRazorpayScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser required for Razorpay checkout.'))
  if (window.Razorpay) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-razorpay-checkout="true"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Razorpay Checkout.')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.dataset.razorpayCheckout = 'true'
    script.onload = () => resolve()
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Could not load Razorpay Checkout. Check your connection or ad blocker.'))
    }
    document.head.appendChild(script)
  })

  return scriptPromise
}

export interface RazorpayCheckoutInput {
  amount: number
  customerName: string
  customerEmail: string
  customerPhone: string
}

export async function payWithRazorpay(input: RazorpayCheckoutInput): Promise<{ paymentId: string; orderId: string }> {
  const orderRes = await fetch('/api/razorpay/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: input.amount }),
  })
  const orderData = (await orderRes.json()) as {
    keyId?: string
    orderId?: string
    amount?: number
    currency?: string
    error?: string
  }

  if (!orderRes.ok || !orderData.keyId || !orderData.orderId || !orderData.amount) {
    throw new Error(orderData.error || 'Could not initialize Razorpay payment.')
  }

  await loadRazorpayScript()
  const RazorpayCtor = window.Razorpay
  if (!RazorpayCtor) {
    throw new Error('Razorpay Checkout failed to initialize.')
  }

  const paymentResponse = await new Promise<RazorpaySuccessPayload>((resolve, reject) => {
    let settled = false
    const rzp = new RazorpayCtor({
      key: orderData.keyId!,
      amount: orderData.amount!,
      currency: orderData.currency || 'INR',
      name: 'NoteBox',
      description: 'NoteBox Stationery Order (Test Mode)',
      order_id: orderData.orderId!,
      prefill: {
        name: input.customerName,
        email: input.customerEmail,
        contact: input.customerPhone,
      },
      theme: { color: '#0b0b0b' },
      handler: (resp) => {
        if (settled) return
        settled = true
        resolve(resp)
      },
      modal: {
        ondismiss: () => {
          if (settled) return
          settled = true
          reject(new Error('Payment window was closed before completion.'))
        },
      },
    })

    rzp.on('payment.failed', (resp) => {
      if (settled) return
      settled = true
      reject(new Error(resp.error?.description || 'Razorpay payment failed.'))
    })

    rzp.open()
  })

  const verifyRes = await fetch('/api/razorpay/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(paymentResponse),
  })
  const verifyData = (await verifyRes.json()) as { verified?: boolean; paymentId?: string; orderId?: string; error?: string }
  if (!verifyRes.ok || !verifyData.verified || !verifyData.paymentId) {
    throw new Error(verifyData.error || 'Razorpay payment verification failed.')
  }

  return {
    paymentId: verifyData.paymentId,
    orderId: verifyData.orderId || paymentResponse.razorpay_order_id,
  }
}
