'use client'

import confetti from 'canvas-confetti'
import { Check } from 'lucide-react'
import { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'
import { formatDate, money } from '../lib/utils'

export default function OrderSuccess({ id }: { id: string }) {
  const { user } = useAuth()
  const { orders } = useStore()
  const order = orders.find((o) => o.id === id)
  const allowed = order && user && (order.userId === user.id || user.role === 'admin')

  useEffect(() => {
    if (!allowed) return
    confetti({ particleCount: 140, spread: 80, origin: { y: 0.3 }, colors: ['#0b0b0b', '#b9b08a', '#f6f3ea'] })
  }, [allowed])

  if (!allowed || !order) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[28px] font-bold">Order not found</p>
        <Link to="/dashboard" className="btn btn-primary mt-8">
          Go to my dashboard
        </Link>
      </div>
    )
  }

  const hasMystery = order.lines.some((l) => l.kind === 'mystery')

  return (
    <div className="wrap flex justify-center py-14">
      <div className="w-full max-w-2xl text-center">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
          <Check className="h-10 w-10" />
        </span>
        <h1 className="mt-6 text-[36px] font-bold">Thank you, {user?.name.split(' ')[0]}!</h1>
        <p className="mt-2 text-neutral-500">
          Order <span className="font-semibold text-ink dark:text-white">{order.id}</span> was placed on {formatDate(order.createdAt)}.
          A confirmation is on its way to {order.email}.
        </p>

        <div className="panel mt-10 text-left">
          <ul className="flex flex-col gap-3">
            {order.lines.map((l) => (
              <li key={l.lineId} className="flex justify-between gap-4 text-[15px]">
                <span>
                  {l.name} <span className="text-neutral-500">× {l.qty}</span>
                </span>
                <span className="font-medium">{money(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 flex flex-col gap-2 border-t border-neutral-200 pt-5 text-[15px] dark:border-neutral-700">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{money(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Coupon {order.coupon}</dt>
                <dd>-{money(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-500">Shipping</dt>
              <dd>{order.shipping === 0 ? 'Free' : money(order.shipping)}</dd>
            </div>
            <div className="flex justify-between text-[20px] font-bold">
              <dt>Total</dt>
              <dd>{money(order.total)}</dd>
            </div>
          </dl>
          <div className="mt-5 rounded-2xl bg-cream p-4 text-[14px] dark:bg-neutral-800">
            <p className="font-semibold">Shipping to</p>
            <p className="text-neutral-600 dark:text-neutral-300">
              {order.address.fullName}, {order.address.line1}, {order.address.city}, {order.address.state} {order.address.zip},{' '}
              {order.address.country}
            </p>
            <p className="mt-2 text-neutral-600 dark:text-neutral-300">Paid with: {order.payment}</p>
          </div>
        </div>

        {hasMystery && (
          <p className="mt-6 rounded-2xl bg-olive/30 px-5 py-4 text-[15px]">
            Your mystery box is waiting. Open it from your dashboard to see what is inside.
          </p>
        )}

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link to="/dashboard?tab=orders" className="btn btn-primary">
            View my orders
          </Link>
          <Link to="/shop" className="btn btn-outline">
            Keep shopping
          </Link>
        </div>
      </div>
    </div>
  )
}
