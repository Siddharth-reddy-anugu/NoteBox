'use client'

import { CheckCircle2, Clock, Mail, MapPin, Package, Phone, Truck, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { DELIVERY_STATUS_LABELS, PARTNER_DELIVERY_STATUSES } from '../data/adminDefaults'
import { Link, navigate } from '../lib/router'
import { formatDate, money } from '../lib/utils'
import type { DeliveryStatus, Order } from '../types'

function statusBadgeClass(status: DeliveryStatus) {
  if (status === 'delivered') return 'bg-emerald-100 text-emerald-800'
  if (status === 'failed' || status === 'delayed') return 'bg-red-100 text-red-700'
  if (status === 'out_for_delivery') return 'bg-amber-100 text-amber-800'
  if (status === 'picked_up' || status === 'in_transit') return 'bg-blue-100 text-blue-800'
  return 'bg-[#ede7ff] text-ink'
}

export default function DeliveryDashboard() {
  const { user, loading, logout } = useAuth()
  const { myDeliveryPartner, myAssignedOrders, products, updateDelivery, toast } = useStore()

  const [filter, setFilter] = useState<'all' | DeliveryStatus>('all')
  const [search, setSearch] = useState('')
  const [draftStatus, setDraftStatus] = useState<Record<string, DeliveryStatus>>({})
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({})
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({})

  if (loading) return <div className="wrap py-28 text-center text-neutral-500">Loading…</div>

  if (!user) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Delivery partner sign-in required</p>
        <p className="mt-3 text-neutral-500">Log in with your delivery partner credentials to view assigned orders.</p>
        <Link to="/login?next=%2Fdelivery" className="btn btn-primary mt-8">
          Log in
        </Link>
      </div>
    )
  }

  if (user.role !== 'delivery') {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Delivery partners only</p>
        <p className="mt-3 text-neutral-500">
          This dashboard is restricted to authorized delivery partners.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          {user.role === 'admin' ? (
            <Link to="/admin?tab=delivery" className="btn btn-primary">
              Open Admin Delivery Management
            </Link>
          ) : (
            <Link to="/shop" className="btn btn-primary">
              Back to shop
            </Link>
          )}
        </div>
      </div>
    )
  }

  const normalizeStatus = (s?: DeliveryStatus): DeliveryStatus => {
    if (!s || s === 'awaiting_pickup') return 'assigned'
    if (s === 'in_transit') return 'out_for_delivery'
    if (s === 'delayed') return 'failed'
    return s
  }

  const assignedCount = myAssignedOrders.length
  const deliveredCount = myAssignedOrders.filter((o) => normalizeStatus(o.deliveryStatus) === 'delivered').length
  const failedCount = myAssignedOrders.filter((o) => normalizeStatus(o.deliveryStatus) === 'failed').length
  const activeCount = assignedCount - deliveredCount - failedCount

  const visibleOrders = myAssignedOrders.filter((o) => {
    const s = normalizeStatus(o.deliveryStatus)
    if (filter !== 'all' && s !== filter) return false
    if (search) {
      const hay = `${o.id} ${o.trackingNumber ?? ''} ${o.address.fullName} ${o.address.city} ${o.email}`.toLowerCase()
      if (!hay.includes(search.toLowerCase())) return false
    }
    return true
  })

  const productNameOf = (id: string) => products.find((p) => p.id === id)?.name ?? 'Item'

  const handleUpdate = (order: Order) => {
    const current = normalizeStatus(order.deliveryStatus)
    const nextStatus = draftStatus[order.id] ?? current
    const note = draftNotes[order.id] ?? ''
    const ok = updateDelivery(order.id, nextStatus, note)
    if (ok) {
      setDraftNotes((prev) => ({ ...prev, [order.id]: '' }))
      toast(`${order.id} updated to ${DELIVERY_STATUS_LABELS[nextStatus]}`)
    }
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Delivery Partner Portal</p>
          <h1 className="section-title">{myDeliveryPartner?.name ?? user.name}</h1>
          <p className="mt-1.5 text-[15px] text-neutral-500">
            {myDeliveryPartner ? `${myDeliveryPartner.region} · ${myDeliveryPartner.phone}` : user.email}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-4 py-1.5 text-[13px] font-semibold ${
              myDeliveryPartner?.active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {myDeliveryPartner?.active !== false ? 'Active partner' : 'Paused'}
          </span>
          <button
            onClick={async () => {
              await logout()
              navigate('/')
            }}
            className="btn btn-outline btn-sm"
          >
            Log out
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel !p-5">
          <span className="nb-chip nb-tone-1 inline-flex h-10 w-10 items-center justify-center rounded-2xl">
            <Package className="nb-chip-icon h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] text-neutral-500">Assigned to me</p>
          <p className="mt-1 text-[28px] font-bold">{assignedCount}</p>
        </div>
        <div className="panel !p-5">
          <span className="nb-chip nb-tone-2 inline-flex h-10 w-10 items-center justify-center rounded-2xl">
            <Truck className="nb-chip-icon h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] text-neutral-500">In progress</p>
          <p className="mt-1 text-[28px] font-bold">{activeCount}</p>
        </div>
        <div className="panel !p-5">
          <span className="nb-chip nb-tone-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl">
            <CheckCircle2 className="nb-chip-icon h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] text-neutral-500">Delivered</p>
          <p className="mt-1 text-[28px] font-bold text-emerald-600">{deliveredCount}</p>
        </div>
        <div className="panel !p-5">
          <span className="nb-chip nb-tone-0 inline-flex h-10 w-10 items-center justify-center rounded-2xl">
            <XCircle className="nb-chip-icon h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] text-neutral-500">Failed attempts</p>
          <p className="mt-1 text-[28px] font-bold text-red-600">{failedCount}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFilter('all')} className={`chip ${filter === 'all' ? 'chip-active' : ''}`}>
            All ({assignedCount})
          </button>
          {PARTNER_DELIVERY_STATUSES.map((s) => (
            <button key={s} onClick={() => setFilter(s)} className={`chip ${filter === s ? 'chip-active' : ''}`}>
              {DELIVERY_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <input
          className="input !w-64 !py-2.5"
          placeholder="Search order, customer, city…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Assigned Orders List */}
      {visibleOrders.length === 0 ? (
        <div className="panel py-16 text-center">
          <Truck className="mx-auto h-10 w-10 text-neutral-400" />
          <p className="mt-4 text-[20px] font-semibold">No assigned orders here</p>
          <p className="mt-1.5 text-[14px] text-neutral-500">
            Only orders assigned to your courier account by the NoteBox admin will appear here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {visibleOrders.map((order) => {
            const currentStatus = normalizeStatus(order.deliveryStatus)
            const selectedStatus = draftStatus[order.id] ?? currentStatus
            const historyOpen = !!expandedHistory[order.id]
            return (
              <article key={order.id} className="panel">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200/70 pb-4 dark:border-neutral-800">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-[20px] font-bold">{order.id}</h2>
                      <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${statusBadgeClass(currentStatus)}`}>
                        {DELIVERY_STATUS_LABELS[currentStatus]}
                      </span>
                      {order.trackingNumber && (
                        <span className="rounded-full bg-cream px-3 py-1 font-mono text-[12px] font-medium text-ink dark:bg-neutral-800 dark:text-neutral-200">
                          {order.trackingNumber}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] text-neutral-500">
                      Ordered {formatDate(order.createdAt)} · Payment: {order.payment} · Total: {money(order.total)}
                      {order.estimatedDelivery ? ` · ETA: ${order.estimatedDelivery}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedHistory((p) => ({ ...p, [order.id]: !p[order.id] }))}
                    className="btn btn-outline btn-sm"
                  >
                    <Clock className="h-4 w-4" />
                    {historyOpen ? 'Hide history' : `History (${order.deliveryHistory?.length ?? 0})`}
                  </button>
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr_1.15fr]">
                  {/* Customer & Address */}
                  <div className="rounded-2xl bg-cream/70 p-4 text-[14px] dark:bg-neutral-800/70">
                    <p className="eyebrow mb-2">Customer & Delivery Address</p>
                    <p className="text-[16px] font-semibold">{order.address.fullName}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      <a href={`tel:${order.address.phone}`} className="hover:underline">
                        {order.address.phone}
                      </a>
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      {order.email}
                    </p>
                    <p className="mt-3 flex items-start gap-1.5 text-neutral-700 dark:text-neutral-200">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        {order.address.line1}, {order.address.city}, {order.address.state} {order.address.zip},{' '}
                        {order.address.country}
                      </span>
                    </p>
                    {order.note && (
                      <p className="mt-2 rounded-xl bg-white/80 px-3 py-2 text-[12px] text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300">
                        Note: {order.note}
                      </p>
                    )}
                  </div>

                  {/* Order Items */}
                  <div className="rounded-2xl border border-neutral-200/80 p-4 text-[14px] dark:border-neutral-800">
                    <p className="eyebrow mb-2">Order Information</p>
                    <ul className="flex flex-col gap-2">
                      {order.lines.map((l) => (
                        <li key={l.lineId} className="flex justify-between gap-2">
                          <div>
                            <p className="font-medium">
                              {l.name} <span className="text-neutral-500">× {l.qty}</span>
                            </p>
                            {l.variant && <p className="text-[12px] text-neutral-500">Variant: {l.variant}</p>}
                            {l.kind !== 'mystery' && l.contents && l.contents.length > 0 && (
                              <p className="text-[12px] text-neutral-500">
                                {l.contents.map(productNameOf).join(', ')}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 font-semibold">{money(l.price * l.qty)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Status Update Controls */}
                  <div className="rounded-2xl border border-neutral-200/80 p-4 dark:border-neutral-800">
                    <p className="eyebrow mb-3">Update Delivery Status</p>
                    <div className="flex flex-col gap-3">
                      <select
                        value={selectedStatus}
                        onChange={(e) =>
                          setDraftStatus((prev) => ({ ...prev, [order.id]: e.target.value as DeliveryStatus }))
                        }
                        aria-label={`Delivery status for ${order.id}`}
                        className="input !py-2.5"
                      >
                        {PARTNER_DELIVERY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {DELIVERY_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      <input
                        value={draftNotes[order.id] ?? ''}
                        onChange={(e) => setDraftNotes((prev) => ({ ...prev, [order.id]: e.target.value }))}
                        placeholder="Delivery note (e.g. Left at front desk)"
                        className="input !py-2.5 text-[13px]"
                      />
                      <button type="button" onClick={() => handleUpdate(order)} className="btn btn-primary btn-sm w-full">
                        Update status
                      </button>
                    </div>
                  </div>
                </div>

                {historyOpen && (
                  <div className="mt-5 border-t border-neutral-200/70 pt-4 dark:border-neutral-800">
                    <p className="mb-3 text-[14px] font-bold">Delivery status history</p>
                    {(order.deliveryHistory ?? []).length === 0 ? (
                      <p className="text-[13px] text-neutral-500">No history events yet.</p>
                    ) : (
                      <ol className="flex flex-col gap-2">
                        {(order.deliveryHistory ?? []).map((ev) => (
                          <li
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 px-4 py-2.5 text-[13px] dark:bg-neutral-800/70"
                          >
                            <div>
                              <span className="font-semibold">{DELIVERY_STATUS_LABELS[ev.status]}</span>
                              <span className="ml-2 text-neutral-600 dark:text-neutral-300">— {ev.note}</span>
                            </div>
                            <span className="text-[12px] text-neutral-500">{formatDate(ev.timestamp)}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
