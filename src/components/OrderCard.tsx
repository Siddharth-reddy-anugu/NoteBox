'use client'

import { Gift } from 'lucide-react'
import { DELIVERY_STATUS_LABELS } from '../data/adminDefaults'
import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'
import { formatDate, money } from '../lib/utils'
import type { Order, OrderStatus } from '../types'
import ProductImage from './ProductImage'

export const STATUS_STEPS: OrderStatus[] = ['processing', 'packed', 'shipped', 'delivered']

export const STATUS_STYLE: Record<OrderStatus, string> = {
  processing: 'bg-amber-100 text-amber-800',
  packed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
}

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${STATUS_STYLE[status]}`}>{status}</span>
}

/** One order with progress, line items, and the reveal flow for mystery boxes. */
export default function OrderCard({ order }: { order: Order }) {
  const { products, revealLine } = useStore()
  const [open, setOpen] = useState(false)
  const step = STATUS_STEPS.indexOf(order.status)
  const nameOf = (id: string) => products.find((p) => p.id === id)

  return (
    <article className="panel !p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold">{order.id}</p>
          <p className="text-[13px] text-neutral-500">{formatDate(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-4">
          <StatusPill status={order.status} />
          <p className="text-[18px] font-bold">{money(order.total)}</p>
        </div>
      </div>

      {order.status !== 'cancelled' && (
        <ol className="mt-5 grid grid-cols-4 gap-2">
          {STATUS_STEPS.map((s, i) => (
            <li key={s}>
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-olive-deep' : 'bg-neutral-200 dark:bg-neutral-700'}`} />
              <p className={`mt-1.5 text-[11px] capitalize ${i <= step ? 'font-semibold' : 'text-neutral-400'}`}>{s}</p>
            </li>
          ))}
        </ol>
      )}

      <ul className="mt-5 flex flex-col gap-3">
        {order.lines.map((l) => {
          const isMystery = l.kind === 'mystery'
          const revealed = order.revealed.includes(l.lineId)
          return (
            <li key={l.lineId} className="text-[14px]">
              <div className="flex justify-between gap-3">
                <span>
                  {l.name} <span className="text-neutral-500">× {l.qty}</span>
                </span>
                <span className="font-medium">{money(l.price * l.qty)}</span>
              </div>

              {isMystery && !revealed && (
                <button onClick={() => revealLine(order.id, l.lineId)} className="btn btn-olive btn-sm mt-3">
                  <Gift className="h-4 w-4" /> Open mystery box
                </button>
              )}

              {isMystery && revealed && l.contents && (
                <div className="mt-3 rounded-2xl bg-cream p-4 dark:bg-neutral-800">
                  <p className="mb-3 text-[13px] font-semibold">Inside your box</p>
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {l.contents.map((id) => {
                      const p = nameOf(id)
                      return (
                        <li key={id} className="flex items-center gap-3">
                          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                            {p && <ProductImage image={p.image} name={p.name} category={p.category} label={false} className="h-full w-full" />}
                          </div>
                          <span className="text-[13px]">{p ? p.name : 'Item no longer listed'}</span>
                        </li>
                      )
                    })}
                  </ul>
                  <p className="mt-3 text-[12px] text-neutral-500">
                    Retail value {money(l.contents.reduce((s, id) => s + (nameOf(id)?.price ?? 0), 0))}
                  </p>
                </div>
              )}

              {!isMystery && l.contents && l.contents.length > 0 && (
                <p className="mt-1 text-[13px] text-neutral-500">
                  Includes: {l.contents.map((id) => nameOf(id)?.name ?? 'Item').join(', ')}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      <button onClick={() => setOpen((o) => !o)} className="mt-5 text-[13px] text-neutral-500 underline">
        {open ? 'Hide delivery details' : 'Show delivery details'}
      </button>
      {open && (
        <div className="mt-3 rounded-2xl bg-cream p-4 text-[13px] dark:bg-neutral-800">
          <p className="font-semibold">{order.address.fullName}</p>
          <p>
            {order.address.line1}, {order.address.city}, {order.address.state} {order.address.zip}, {order.address.country}
          </p>
          <p className="mt-2 text-neutral-500">Paid with: {order.payment}</p>
          {order.deliveryPartnerName && (
            <p className="mt-1 text-neutral-600 dark:text-neutral-300">
              Courier: <span className="font-semibold">{order.deliveryPartnerName}</span>
              {order.trackingNumber && <> · Tracking: <span className="font-mono">{order.trackingNumber}</span></>}
              {order.deliveryStatus && <> · {DELIVERY_STATUS_LABELS[order.deliveryStatus]}</>}
            </p>
          )}
          {order.note && <p className="mt-2 text-neutral-500">Note: {order.note}</p>}
          <Link to={`/order/${order.id}`} className="mt-2 inline-block font-semibold underline">
            View receipt
          </Link>
        </div>
      )}
    </article>
  )
}
