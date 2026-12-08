'use client'

import { Banknote, CreditCard, ShieldCheck, Smartphone } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import AddressForm from '../components/AddressForm'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { EMPTY_ADDRESS, validateAddress } from '../lib/address'
import { payWithRazorpay } from '../lib/razorpay'
import { Link, useNavigate } from '../lib/router'
import { calcTotals, money } from '../lib/utils'
import type { Address } from '../types'

type Method = 'card' | 'upi' | 'razorpay' | 'cod'

const METHODS: { id: Method; label: string; icon: typeof CreditCard }[] = [
  { id: 'razorpay', label: 'Razorpay', icon: ShieldCheck },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'cod', label: 'Cash on delivery', icon: Banknote },
]

function validatePayment(method: Method, f: { card: string; expiry: string; cvc: string; upi: string }) {
  const e: Record<string, string> = {}
  if (method === 'card') {
    if (!/^\d{13,19}$/.test(f.card.replace(/\s/g, ''))) e.card = 'Enter a valid card number.'
    const m = /^(\d{2})\s*\/\s*(\d{2})$/.exec(f.expiry.trim())
    if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.expiry = 'Use MM/YY.'
    else {
      const now = new Date()
      const exp = new Date(2000 + Number(m[2]), Number(m[1]), 0, 23, 59)
      if (exp < now) e.expiry = 'This card has expired.'
    }
    if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = 'Enter the 3 or 4 digit code.'
  }
  if (method === 'upi' && !/^[\w.\-]{2,}@[A-Za-z]{2,}$/.test(f.upi.trim())) e.upi = 'Enter a valid UPI ID, like name@bank.'
  return e
}

function verifyOnlinePayment(method: Method, f: { card: string; expiry: string; cvc: string; upi: string }): boolean {
  if (method === 'cod') return false
  return Object.keys(validatePayment(method, f)).length === 0
}

export default function Checkout() {
  const { user, loading } = useAuth()
  const { cart, cartSubtotal, coupon, address: saved, saveAddress, placeOrder, coupons, adminSettings, toast } = useStore()
  const nav = useNavigate()

  const [address, setAddress] = useState<Address>({ ...EMPTY_ADDRESS, fullName: user?.name ?? '' })
  const [prefilled, setPrefilled] = useState(false)
  const [remember, setRemember] = useState(true)
  const [method, setMethod] = useState<Method>('card')
  const [pay, setPay] = useState({ card: '', expiry: '', cvc: '', upi: '' })
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!loading && !user) nav('/login?next=%2Fcheckout', { replace: true })
  }, [loading, user, nav])

  // Use the saved address once it has loaded for this user.
  useEffect(() => {
    if (!prefilled && saved) {
      setAddress(saved)
      setPrefilled(true)
    }
  }, [saved, prefilled])

  useEffect(() => {
    if (user && !saved) setAddress((a) => (a.fullName ? a : { ...a, fullName: user.name }))
  }, [user, saved])

  const totals = calcTotals(cartSubtotal, coupon, coupons, {
    freeOver: adminSettings.freeShippingOver,
    flat: adminSettings.flatShipping,
  })

  if (!user) return null

  if (cart.length === 0) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[28px] font-bold">Nothing to check out</p>
        <Link to="/shop" className="btn btn-primary mt-8">
          Browse the shop
        </Link>
      </div>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const errs = { ...validateAddress(address), ...validatePayment(method, pay) }
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      toast('Please fix the highlighted fields.', 'error')
      return
    }

    setBusy(true)
    if (remember) saveAddress(address)

    let paymentLabel = 'Cash on delivery'
    let paymentVerified = false

    if (method === 'razorpay') {
      try {
        const result = await payWithRazorpay({
          amount: totals.total,
          customerName: address.fullName,
          customerEmail: user.email,
          customerPhone: address.phone,
        })
        paymentLabel = `Razorpay (${result.paymentId})`
        paymentVerified = true
      } catch (err) {
        setBusy(false)
        toast(err instanceof Error ? err.message : 'Razorpay payment failed.', 'error')
        return
      }
    } else if (method === 'card' || method === 'upi') {
      paymentVerified = verifyOnlinePayment(method, pay)
      if (!paymentVerified) {
        setBusy(false)
        toast('Payment verification failed. Please check your payment details.', 'error')
        return
      }
      paymentLabel =
        method === 'card' ? `Card ending ${pay.card.replace(/\s/g, '').slice(-4)}` : `UPI ${pay.upi}`
    }

    const order = placeOrder({
      address,
      payment: paymentLabel,
      paymentMethod: method,
      paymentVerified,
      coupon: coupon || undefined,
      note: note.trim() || undefined,
    })
    setBusy(false)
    if (order) nav(`/order/${order.id}`)
    else toast('Could not place the order. Please try again.', 'error')
  }

  return (
    <form onSubmit={submit} noValidate className="wrap py-10 lg:py-14">
      <h1 className="section-title mb-10">Checkout</h1>

      <div className="grid gap-10 lg:grid-cols-[1fr_420px]">
        <div className="flex flex-col gap-8">
          <section className="panel">
            <h2 className="mb-1 text-[22px] font-bold">Delivery details</h2>
            <p className="mb-6 text-[14px] text-neutral-500">Order updates go to {user.email}</p>
            <AddressForm value={address} onChange={setAddress} errors={errors} />
            <label className="mt-5 flex cursor-pointer items-center gap-3 text-[14px]">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-5 w-5 accent-ink" />
              Save this address for next time
            </label>
          </section>

          <section className="panel">
            <h2 className="mb-6 text-[22px] font-bold">Payment</h2>
            <div className="mb-6 flex flex-wrap gap-3">
              {METHODS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMethod(id)}
                  className={`chip !px-5 !py-3 !text-[15px] ${method === id ? 'chip-active' : ''}`}
                >
                  <Icon className="h-5 w-5" /> {label}
                </button>
              ))}
            </div>

            {method === 'card' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor="card">
                    Card number
                  </label>
                  <input
                    id="card"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="4242 4242 4242 4242"
                    className="input"
                    value={pay.card}
                    onChange={(e) => setPay({ ...pay, card: e.target.value })}
                  />
                  {errors.card && <p className="field-error">{errors.card}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="expiry">
                    Expiry
                  </label>
                  <input
                    id="expiry"
                    placeholder="MM/YY"
                    autoComplete="cc-exp"
                    className="input"
                    value={pay.expiry}
                    onChange={(e) => setPay({ ...pay, expiry: e.target.value })}
                  />
                  {errors.expiry && <p className="field-error">{errors.expiry}</p>}
                </div>
                <div>
                  <label className="label" htmlFor="cvc">
                    CVC
                  </label>
                  <input
                    id="cvc"
                    inputMode="numeric"
                    autoComplete="cc-csc"
                    placeholder="123"
                    className="input"
                    value={pay.cvc}
                    onChange={(e) => setPay({ ...pay, cvc: e.target.value })}
                  />
                  {errors.cvc && <p className="field-error">{errors.cvc}</p>}
                </div>
              </div>
            )}

            {method === 'upi' && (
              <div>
                <label className="label" htmlFor="upi">
                  UPI ID
                </label>
                <input
                  id="upi"
                  placeholder="name@bank"
                  className="input"
                  value={pay.upi}
                  onChange={(e) => setPay({ ...pay, upi: e.target.value })}
                />
                {errors.upi && <p className="field-error">{errors.upi}</p>}
              </div>
            )}

            {method === 'razorpay' && (
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 text-[14px] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-300">
                <p className="font-semibold text-ink dark:text-white">Razorpay Test Checkout</p>
                <p className="mt-1">
                  Pay securely in test mode using Razorpay Cards, UPI (<code className="font-mono">success@razorpay</code>), Netbanking, or Wallets. Your order and confirmation email complete automatically after signature verification.
                </p>
              </div>
            )}

            {method === 'cod' && <p className="text-neutral-500">Pay in cash when your order arrives.</p>}

            <p className="mt-6 rounded-2xl bg-cream px-4 py-3 text-[13px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
              This is a demo store, so no payment is processed and card details are never stored.
            </p>
          </section>

          <section className="panel">
            <label className="label !pl-0" htmlFor="note">
              Order note (optional)
            </label>
            <textarea id="note" rows={3} className="input-area" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Gift message or delivery instructions" />
          </section>
        </div>

        <aside className="panel h-fit lg:sticky lg:top-[120px]">
          <h2 className="mb-5 text-[22px] font-bold">In your order</h2>
          <ul className="mb-6 flex max-h-64 flex-col gap-3 overflow-y-auto pr-1">
            {cart.map((l) => (
              <li key={l.lineId} className="flex justify-between gap-3 text-[14px]">
                <span>
                  {l.name} <span className="text-neutral-500">× {l.qty}</span>
                </span>
                <span className="shrink-0 font-medium">{money(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="flex flex-col gap-3 border-t border-neutral-200 pt-5 text-[15px] dark:border-neutral-700">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{money(cartSubtotal)}</dd>
            </div>
            {totals.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Coupon {coupon}</dt>
                <dd>-{money(totals.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-500">Shipping</dt>
              <dd>{totals.shipping === 0 ? 'Free' : money(totals.shipping)}</dd>
            </div>
            <div className="mt-1 flex justify-between text-[22px] font-bold">
              <dt>Total</dt>
              <dd>{money(totals.total)}</dd>
            </div>
          </dl>
          <button type="submit" disabled={busy} className="btn btn-primary mt-7 w-full">
            {busy
              ? 'Processing…'
              : method === 'razorpay'
                ? `Pay with Razorpay · ${money(totals.total)}`
                : `Place order · ${money(totals.total)}`}
          </button>
          <Link to="/cart" className="mt-4 block text-center text-[14px] text-neutral-500 underline">
            Back to cart
          </Link>
        </aside>
      </div>
    </form>
  )
}
