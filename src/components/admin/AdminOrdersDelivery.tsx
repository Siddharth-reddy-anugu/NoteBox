'use client'

import { Clock, Eye, MapPin, Pencil, Plus, Truck } from 'lucide-react'
import { useState } from 'react'
import Modal from '../Modal'
import { StatusPill } from '../OrderCard'
import { useStore } from '../../context/StoreContext'
import { DELIVERY_STATUS_LABELS, MAX_DELIVERY_PARTNERS, PARTNER_DELIVERY_STATUSES } from '../../data/adminDefaults'
import { Link } from '../../lib/router'
import { formatDate, money, uid } from '../../lib/utils'
import type { DeliveryPartner, DeliveryStatus, Order, OrderStatus } from '../../types'

const STATUSES: OrderStatus[] = ['processing', 'packed', 'shipped', 'delivered', 'cancelled']
const DELIVERY_STATUSES: DeliveryStatus[] = PARTNER_DELIVERY_STATUSES

export function AdminOrders() {
  const { orders, setOrderStatus, toast } = useStore()
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)

  const rows = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false
    if (search && !`${o.id} ${o.email} ${o.address.fullName}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {['all', ...STATUSES].map((s) => (
            <button key={s} onClick={() => setStatusFilter(s)} className={`chip capitalize ${statusFilter === s ? 'chip-active' : ''}`}>
              {s}
            </button>
          ))}
        </div>
        <input
          className="input !w-64 !py-2.5"
          placeholder="Search order ID or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {rows.length === 0 ? (
        <div className="panel py-12 text-center text-neutral-500">No orders match the current filter.</div>
      ) : (
        <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
          <table className="w-full min-w-[820px] text-left text-[14px]">
            <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Date</th>
                <th className="p-4">Items</th>
                <th className="p-4">Total</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-t border-neutral-200/80 dark:border-neutral-800">
                  <td className="p-4 font-semibold">
                    <Link to={`/order/${o.id}`} className="hover:underline">
                      {o.id}
                    </Link>
                  </td>
                  <td className="p-4">
                    <p className="font-medium">{o.address.fullName}</p>
                    <p className="text-[12px] text-neutral-500">{o.email}</p>
                  </td>
                  <td className="p-4 text-neutral-500">{formatDate(o.createdAt)}</td>
                  <td className="p-4">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                  <td className="p-4 font-medium">{money(o.total)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2.5">
                      <StatusPill status={o.status} />
                      <select
                        value={o.status}
                        onChange={(e) => {
                          setOrderStatus(o.id, e.target.value as OrderStatus)
                          toast(`${o.id} marked ${e.target.value}`)
                        }}
                        aria-label={`Status for ${o.id}`}
                        className="rounded-full border border-neutral-300 bg-transparent px-3 py-1.5 text-[13px] capitalize dark:border-neutral-700"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s} className="text-ink">
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <button onClick={() => setSelected(o)} className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800" aria-label={`Inspect ${o.id}`}>
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? `Order ${selected.id}` : ''} wide>
        {selected && (
          <div className="flex flex-col gap-5 text-[14px]">
            <div className="grid gap-4 rounded-2xl bg-cream p-4 sm:grid-cols-2 dark:bg-neutral-800">
              <div>
                <p className="text-[12px] uppercase tracking-wider text-neutral-500">Customer & Shipping</p>
                <p className="mt-1 font-semibold">{selected.address.fullName}</p>
                <p className="text-neutral-600 dark:text-neutral-300">{selected.email}</p>
                <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                  {selected.address.line1}, {selected.address.city}, {selected.address.state} {selected.address.zip}
                </p>
              </div>
              <div>
                <p className="text-[12px] uppercase tracking-wider text-neutral-500">Payment & Courier</p>
                <p className="mt-1">Paid via {selected.payment}</p>
                {selected.coupon && <p className="text-emerald-700">Coupon applied: {selected.coupon}</p>}
                <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                  Courier: {selected.deliveryPartnerName || 'Unassigned'}
                  {selected.trackingNumber ? ` (${selected.trackingNumber})` : ''}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 font-semibold">Line items</p>
              <ul className="flex flex-col gap-2">
                {selected.lines.map((l) => (
                  <li key={l.lineId} className="flex justify-between rounded-xl border border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
                    <div>
                      <p className="font-medium">
                        {l.name} × {l.qty}
                      </p>
                      {l.details && l.details.length > 0 && (
                        <p className="text-[12px] text-neutral-500">{l.details.join(' · ')}</p>
                      )}
                    </div>
                    <span className="font-semibold">{money(l.price * l.qty)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-between border-t border-neutral-200 pt-3 text-[16px] font-bold dark:border-neutral-800">
              <span>Order total</span>
              <span>{money(selected.total)}</span>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export function AdminDelivery() {
  const {
    orders,
    deliveryPartners,
    saveDeliveryPartner,
    deleteDeliveryPartner,
    assignDelivery,
    updateDelivery,
    toast,
  } = useStore()

  const [partnerModal, setPartnerModal] = useState(false)
  const [editingPartnerId, setEditingPartnerId] = useState<string | null>(null)
  const [partnerForm, setPartnerForm] = useState<DeliveryPartner>({
    id: '',
    name: '',
    email: '',
    phone: '',
    region: '',
    active: true,
  })
  const [partnerPassword, setPartnerPassword] = useState('')
  const [partnerBusy, setPartnerBusy] = useState(false)
  const [assigning, setAssigning] = useState<Order | null>(null)
  const [partnerId, setPartnerId] = useState('')
  const [tracking, setTracking] = useState('')
  const [eta, setEta] = useState('')

  const [historyOrder, setHistoryOrder] = useState<Order | null>(null)
  const [nextStatus, setNextStatus] = useState<DeliveryStatus>('out_for_delivery')
  const [statusNote, setStatusNote] = useState('')
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | DeliveryStatus>('all')

  const activePartners = deliveryPartners.filter((p) => p.active)
  const atLimit = deliveryPartners.length >= MAX_DELIVERY_PARTNERS
  const trackableOrders = orders.filter((o) => o.status !== 'cancelled')
  const normalizeStatus = (s?: DeliveryStatus): DeliveryStatus => {
    if (!s || s === 'awaiting_pickup') return 'assigned'
    if (s === 'in_transit') return 'out_for_delivery'
    if (s === 'delayed') return 'failed'
    return s
  }
  const filteredOrders = trackableOrders.filter(
    (o) => deliveryFilter === 'all' || normalizeStatus(o.deliveryStatus) === deliveryFilter,
  )

  const openNewPartner = () => {
    if (atLimit) {
      toast(`Maximum of ${MAX_DELIVERY_PARTNERS} delivery partners reached.`, 'error')
      return
    }
    setEditingPartnerId(null)
    setPartnerForm({ id: '', name: '', email: '', phone: '', region: '', active: true })
    setPartnerPassword('')
    setPartnerModal(true)
  }

  const openEditPartner = (p: DeliveryPartner) => {
    setEditingPartnerId(p.id)
    setPartnerForm({ ...p })
    setPartnerPassword('')
    setPartnerModal(true)
  }

  const openAssign = (o: Order) => {
    setAssigning(o)
    setPartnerId(o.deliveryPartnerId || activePartners[0]?.id || '')
    setTracking(o.trackingNumber || `TRK-${o.id.replace('NB-', '')}`)
    setEta(o.estimatedDelivery || '')
  }

  const submitAssign = () => {
    if (!assigning || !partnerId) return toast('Select a delivery partner.', 'error')
    assignDelivery(assigning.id, partnerId, tracking, eta)
    setAssigning(null)
    toast(assigning.deliveryPartnerId ? 'Order reassigned to delivery partner' : 'Delivery partner assigned')
  }

  const openHistory = (o: Order) => {
    setHistoryOrder(o)
    setNextStatus(normalizeStatus(o.deliveryStatus))
    setStatusNote('')
  }

  const submitDeliveryUpdate = () => {
    if (!historyOrder) return
    const ok = updateDelivery(historyOrder.id, nextStatus, statusNote)
    if (ok) {
      setStatusNote('')
      toast(`Delivery updated to ${DELIVERY_STATUS_LABELS[nextStatus]}`)
    }
  }

  const savePartnerForm = async () => {
    setPartnerBusy(true)
    const id = editingPartnerId ?? uid('dp')
    const res = await saveDeliveryPartner(
      { ...partnerForm, id },
      partnerPassword.trim() ? partnerPassword.trim() : undefined,
    )
    setPartnerBusy(false)
    if (res.error) return toast(res.error, 'error')
    setPartnerModal(false)
    toast(editingPartnerId ? 'Delivery partner updated' : 'Delivery partner & login credentials created')
  }

  // Keep modal view synced with updated order state
  const liveHistoryOrder = historyOrder ? orders.find((o) => o.id === historyOrder.id) ?? historyOrder : null

  return (
    <div className="flex flex-col gap-8">
      {/* Delivery Partners */}
      <section className="panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold">
              Delivery partners ({deliveryPartners.length} / {MAX_DELIVERY_PARTNERS})
            </h2>
            <p className="text-[13px] text-neutral-500">
              Create up to {MAX_DELIVERY_PARTNERS} delivery partner accounts with unique login credentials
            </p>
          </div>
          <button
            onClick={openNewPartner}
            disabled={atLimit}
            title={atLimit ? `Maximum ${MAX_DELIVERY_PARTNERS} partners allowed` : undefined}
            className="btn btn-primary btn-sm"
          >
            <Plus className="h-4 w-4" /> Add partner
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {deliveryPartners.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-[24px] border border-neutral-200 bg-white/80 p-4 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{p.name}</p>
                  <button
                    onClick={async () => {
                      const res = await saveDeliveryPartner({ ...p, active: !p.active })
                      if (res.error) toast(res.error, 'error')
                    }}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.active ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                    }`}
                  >
                    {p.active ? 'Active' : 'Paused'}
                  </button>
                </div>
                <p className="mt-1 truncate text-[12px] font-medium text-violet-700 dark:text-violet-300">{p.email}</p>
                <p className="mt-0.5 text-[12px] text-neutral-500">{p.region || 'Standard coverage'}</p>
                <p className="mt-0.5 text-[12px] text-neutral-500">{p.phone || '–'}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-[12px] dark:border-neutral-800">
                <button onClick={() => openEditPartner(p)} className="inline-flex items-center gap-1 font-medium hover:underline">
                  <Pencil className="h-3 w-3" /> Edit
                </button>
                <button
                  onClick={async () => {
                    await deleteDeliveryPartner(p.id)
                    toast('Partner removed')
                  }}
                  className="text-red-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Partner Performance Monitoring */}
      <section className="panel">
        <div className="mb-4">
          <h2 className="text-[20px] font-bold">Partner performance</h2>
          <p className="text-[13px] text-neutral-500">Live delivery metrics across assigned orders</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[14px]">
            <thead>
              <tr className="border-b border-neutral-200 text-[12px] uppercase tracking-wider text-neutral-500 dark:border-neutral-800">
                <th className="py-3 pr-4">Partner</th>
                <th className="px-3 py-3">Assigned</th>
                <th className="px-3 py-3">Active</th>
                <th className="px-3 py-3">Delivered</th>
                <th className="px-3 py-3">Failed</th>
                <th className="pl-3 py-3">Completion rate</th>
              </tr>
            </thead>
            <tbody>
              {deliveryPartners.map((p) => {
                const mine = trackableOrders.filter((o) => o.deliveryPartnerId === p.id)
                const delivered = mine.filter((o) => normalizeStatus(o.deliveryStatus) === 'delivered').length
                const failed = mine.filter((o) => normalizeStatus(o.deliveryStatus) === 'failed').length
                const active = mine.length - delivered - failed
                const rate = mine.length > 0 ? Math.round((delivered / mine.length) * 100) : 0
                return (
                  <tr key={p.id} className="border-b border-neutral-100 dark:border-neutral-800/70">
                    <td className="py-3 pr-4">
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-[12px] text-neutral-500">{p.email}</p>
                    </td>
                    <td className="px-3 py-3 font-medium">{mine.length}</td>
                    <td className="px-3 py-3">{active}</td>
                    <td className="px-3 py-3 font-semibold text-emerald-600">{delivered}</td>
                    <td className="px-3 py-3 font-semibold text-red-600">{failed}</td>
                    <td className="pl-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${rate}%` }} />
                        </div>
                        <span className="text-[13px] font-semibold">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Order Tracking & Delivery Dispatch */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold">Order tracking & dispatch</h2>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setDeliveryFilter('all')} className={`chip ${deliveryFilter === 'all' ? 'chip-active' : ''}`}>
              All ({trackableOrders.length})
            </button>
            {DELIVERY_STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => setDeliveryFilter(s)}
                className={`chip ${deliveryFilter === s ? 'chip-active' : ''}`}
              >
                {DELIVERY_STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="panel py-12 text-center text-neutral-500">
            No active shipments in this stage. Orders appear here once placed.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
            <table className="w-full min-w-[880px] text-left text-[14px]">
              <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
                <tr>
                  <th className="p-4">Order</th>
                  <th className="p-4">Destination</th>
                  <th className="p-4">Delivery partner</th>
                  <th className="p-4">Tracking #</th>
                  <th className="p-4">Delivery status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => {
                  const ds = normalizeStatus(o.deliveryStatus)
                  return (
                    <tr key={o.id} className="border-t border-neutral-200/80 dark:border-neutral-800">
                      <td className="p-4 font-semibold">
                        {o.id}
                        <p className="text-[12px] font-normal text-neutral-500">{formatDate(o.createdAt)}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-medium">{o.address.fullName}</p>
                        <p className="flex items-center gap-1 text-[12px] text-neutral-500">
                          <MapPin className="h-3.5 w-3.5" /> {o.address.city}, {o.address.state}
                        </p>
                      </td>
                      <td className="p-4">
                        {o.deliveryPartnerName ? (
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Truck className="h-4 w-4 text-violet-600" /> {o.deliveryPartnerName}
                          </span>
                        ) : (
                          <span className="text-amber-600">Unassigned</span>
                        )}
                      </td>
                      <td className="p-4 font-mono text-[13px]">{o.trackingNumber || '–'}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                            ds === 'delivered'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ds === 'failed'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-[#ede7ff] text-ink'
                          }`}
                        >
                          {DELIVERY_STATUS_LABELS[ds]}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => openAssign(o)} className="btn btn-outline btn-sm !px-3.5 !py-1.5 !text-[12px]">
                            {o.deliveryPartnerId ? 'Reassign' : 'Assign'}
                          </button>
                          <button onClick={() => openHistory(o)} className="btn btn-primary btn-sm !px-3.5 !py-1.5 !text-[12px]">
                            <Clock className="h-3.5 w-3.5" /> Track & history
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Assign Partner Modal */}
      <Modal open={!!assigning} onClose={() => setAssigning(null)} title={assigning ? `Assign courier · ${assigning.id}` : ''}>
        {assigning && (
          <div className="flex flex-col gap-4">
            <div>
              <label className="label" htmlFor="dp-select">
                Delivery partner
              </label>
              <select id="dp-select" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} className="input">
                {activePartners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.region})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="dp-trk">
                Tracking number
              </label>
              <input id="dp-trk" value={tracking} onChange={(e) => setTracking(e.target.value)} className="input" />
            </div>
            <div>
              <label className="label" htmlFor="dp-eta">
                Estimated delivery date (optional)
              </label>
              <input id="dp-eta" type="date" value={eta} onChange={(e) => setEta(e.target.value)} className="input" />
            </div>
            <button onClick={submitAssign} className="btn btn-primary mt-2 w-full">
              Save assignment
            </button>
          </div>
        )}
      </Modal>

      {/* Update Status & View History Modal */}
      <Modal
        open={!!liveHistoryOrder}
        onClose={() => setHistoryOrder(null)}
        title={liveHistoryOrder ? `Delivery tracking · ${liveHistoryOrder.id}` : ''}
        wide
      >
        {liveHistoryOrder && (
          <div className="flex flex-col gap-6">
            <div className="grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-3 dark:bg-neutral-800">
              <div>
                <p className="text-[12px] text-neutral-500">Courier</p>
                <p className="font-semibold">{liveHistoryOrder.deliveryPartnerName || 'Unassigned'}</p>
              </div>
              <div>
                <p className="text-[12px] text-neutral-500">Tracking</p>
                <p className="font-mono font-semibold">{liveHistoryOrder.trackingNumber || 'Pending'}</p>
              </div>
              <div>
                <p className="text-[12px] text-neutral-500">Estimated arrival</p>
                <p className="font-semibold">{liveHistoryOrder.estimatedDelivery || '2–5 business days'}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="del-status">
                  Update status
                </label>
                <select
                  id="del-status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as DeliveryStatus)}
                  className="input !py-2.5"
                >
                  {DELIVERY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {DELIVERY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="del-note">
                  Tracking note
                </label>
                <input
                  id="del-note"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Left sorting facility"
                  className="input !py-2.5"
                />
              </div>
              <button onClick={submitDeliveryUpdate} className="btn btn-primary btn-sm">
                Log update
              </button>
            </div>

            <div>
              <h3 className="mb-3 text-[16px] font-bold">Delivery history</h3>
              <ol className="flex flex-col gap-3">
                {(liveHistoryOrder.deliveryHistory ?? []).length === 0 ? (
                  <li className="text-[14px] text-neutral-500">No tracking events logged yet.</li>
                ) : (
                  (liveHistoryOrder.deliveryHistory ?? []).map((ev) => (
                    <li key={ev.id} className="flex items-start justify-between gap-4 rounded-2xl border border-neutral-200 px-4 py-3 text-[14px] dark:border-neutral-800">
                      <div>
                        <p className="font-semibold">{DELIVERY_STATUS_LABELS[ev.status]}</p>
                        <p className="text-neutral-600 dark:text-neutral-300">{ev.note}</p>
                        {ev.partnerName && <p className="mt-0.5 text-[12px] text-neutral-400">Courier: {ev.partnerName}</p>}
                      </div>
                      <span className="shrink-0 text-[12px] text-neutral-500">{formatDate(ev.timestamp)}</span>
                    </li>
                  ))
                )}
              </ol>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Partner Modal */}
      <Modal
        open={partnerModal}
        onClose={() => setPartnerModal(false)}
        title={editingPartnerId ? 'Edit delivery partner' : 'Create delivery partner'}
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="dp-name">
              Partner name
            </label>
            <input
              id="dp-name"
              value={partnerForm.name}
              onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
              placeholder="e.g. RapidDesk Couriers"
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="dp-email">
              Login email (unique credential)
            </label>
            <input
              id="dp-email"
              type="email"
              value={partnerForm.email}
              onChange={(e) => setPartnerForm({ ...partnerForm, email: e.target.value })}
              placeholder="partner@notebox.delivery"
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="dp-pass">
              {editingPartnerId ? 'New password (leave blank to keep current)' : 'Login password (min 6 chars)'}
            </label>
            <input
              id="dp-pass"
              type="password"
              value={partnerPassword}
              onChange={(e) => setPartnerPassword(e.target.value)}
              placeholder="••••••••"
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="dp-phone">
              Dispatch phone
            </label>
            <input
              id="dp-phone"
              value={partnerForm.phone}
              onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
              placeholder="+1 (800) 555-0199"
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="dp-reg">
              Zone / coverage
            </label>
            <input
              id="dp-reg"
              value={partnerForm.region}
              onChange={(e) => setPartnerForm({ ...partnerForm, region: e.target.value })}
              placeholder="South Metro Zone"
              className="input"
            />
          </div>
          <button onClick={savePartnerForm} disabled={partnerBusy} className="btn btn-primary mt-2 w-full">
            {partnerBusy ? 'Saving…' : editingPartnerId ? 'Save partner changes' : 'Create partner & credentials'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
