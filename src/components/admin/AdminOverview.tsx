'use client'

import { ArrowUpRight, Box, DollarSign, PackageCheck, Repeat, ShoppingBag, Truck } from 'lucide-react'
import { useMemo } from 'react'
import { useStore } from '../../context/StoreContext'
import { Link } from '../../lib/router'
import { money } from '../../lib/utils'
import type { OrderStatus } from '../../types'

const STATUS_BARS: { id: OrderStatus; label: string; color: string }[] = [
  { id: 'processing', label: 'Processing', color: 'bg-[#ffd36b]' },
  { id: 'packed', label: 'Packed', color: 'bg-[#6fb4ff]' },
  { id: 'shipped', label: 'Shipped', color: 'bg-[#a78bfa]' },
  { id: 'delivered', label: 'Delivered', color: 'bg-[#5ed3a8]' },
  { id: 'cancelled', label: 'Cancelled', color: 'bg-[#ff7a66]' },
]

export default function AdminOverview() {
  const { products, orders, subs, reviews, supportMessages, adminSettings } = useStore()

  const analytics = useMemo(() => {
    const live = orders.filter((o) => o.status !== 'cancelled')
    const revenue = live.reduce((s, o) => s + o.total, 0)
    const avgOrder = live.length > 0 ? revenue / live.length : 0
    const sold = new Map<string, number>()
    const catRevenue = new Map<string, number>()

    live.forEach((o) =>
      o.lines.forEach((l) => {
        if (l.kind === 'product' && l.productId) {
          sold.set(l.productId, (sold.get(l.productId) ?? 0) + l.qty)
          const cat = products.find((p) => p.id === l.productId)?.category ?? 'Other'
          catRevenue.set(cat, (catRevenue.get(cat) ?? 0) + l.price * l.qty)
        }
      }),
    )

    const topProducts = [...sold.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
    const topCategories = [...catRevenue.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      const key = d.toDateString()
      const dayOrders = live.filter((o) => new Date(o.createdAt).toDateString() === key)
      return {
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        total: dayOrders.reduce((s, o) => s + o.total, 0),
        count: dayOrders.length,
      }
    })

    return {
      revenue,
      avgOrder,
      topProducts,
      topCategories,
      days,
      pendingPacking: orders.filter((o) => o.status === 'processing').length,
      inTransit: orders.filter(
        (o) => o.deliveryStatus === 'picked_up' || o.deliveryStatus === 'in_transit' || o.deliveryStatus === 'out_for_delivery',
      ).length,
      activeSubs: subs.filter((s) => s.status === 'active').length,
      openTickets: supportMessages.filter((m) => m.status === 'open').length,
    }
  }, [orders, products, subs, supportMessages])

  const lowStock = products.filter((p) => p.stock < adminSettings.lowStockThreshold)
  const maxDay = Math.max(1, ...analytics.days.map((d) => d.total))
  const totalOrders = Math.max(1, orders.length)

  const kpis = [
    { label: 'Total revenue', value: money(analytics.revenue), icon: DollarSign, tone: 'nb-tone-2' },
    { label: 'Orders placed', value: String(orders.length), icon: ShoppingBag, tone: 'nb-tone-1' },
    { label: 'Avg. order value', value: money(analytics.avgOrder), icon: PackageCheck, tone: 'nb-tone-3' },
    { label: 'Active subscribers', value: String(analytics.activeSubs), icon: Repeat, tone: 'nb-tone-4' },
    { label: 'Awaiting packing', value: String(analytics.pendingPacking), icon: Box, tone: 'nb-tone-0' },
    { label: 'Out / in transit', value: String(analytics.inTransit), icon: Truck, tone: 'nb-tone-5' },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="panel !p-5">
            <span className={`nb-chip ${tone} inline-flex h-10 w-10 items-center justify-center rounded-2xl`}>
              <Icon className="nb-chip-icon h-5 w-5" />
            </span>
            <p className="mt-4 text-[13px] text-neutral-500">{label}</p>
            <p className="mt-1 text-[28px] font-bold tracking-tight">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr]">
        <section className="panel">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[20px] font-bold">Revenue, last 7 days</h2>
              <p className="text-[13px] text-neutral-500">Live daily sales excluding cancelled orders</p>
            </div>
            <span className="rounded-full bg-cream px-3.5 py-1.5 text-[12px] font-semibold dark:bg-neutral-800">
              {orders.length} total orders
            </span>
          </div>
          <div className="flex h-52 items-end gap-3">
            {analytics.days.map((d) => (
              <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-[11px] font-medium text-neutral-500">
                  {d.total > 0 ? money(Math.round(d.total)) : ''}
                </span>
                <div
                  title={`${d.label}: ${money(d.total)} (${d.count} orders)`}
                  className="w-full rounded-t-2xl bg-gradient-to-t from-[#a78bfa] via-[#ffd36b] to-[#5ed3a8] transition-all"
                  style={{ height: `${Math.max(5, (d.total / maxDay) * 100)}%` }}
                />
                <span className="text-[12px] text-neutral-500">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h2 className="mb-5 text-[20px] font-bold">Order pipeline</h2>
          <div className="flex flex-col gap-3.5">
            {STATUS_BARS.map((s) => {
              const count = orders.filter((o) => o.status === s.id).length
              const pct = Math.round((count / totalOrders) * 100)
              return (
                <div key={s.id}>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span className="font-medium">{s.label}</span>
                    <span className="text-neutral-500">
                      {count} ({orders.length ? pct : 0}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${orders.length ? pct : 0}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="panel">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold">Best sellers</h2>
            <Link to="/admin?tab=products" className="text-[13px] font-medium text-neutral-500 hover:underline">
              Catalogue
            </Link>
          </div>
          {analytics.topProducts.length === 0 ? (
            <p className="text-[14px] text-neutral-500">No product sales recorded yet.</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {analytics.topProducts.map(([id, n]) => (
                <li key={id} className="flex justify-between gap-3 text-[14px]">
                  <span className="truncate">{products.find((p) => p.id === id)?.name ?? id}</span>
                  <span className="shrink-0 font-semibold">{n} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="panel">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold">Low stock alerts ({lowStock.length})</h2>
            <Link to="/admin?tab=inventory" className="inline-flex items-center gap-1 text-[13px] font-medium text-neutral-500 hover:underline">
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-[14px] text-neutral-500">All products meet the {adminSettings.lowStockThreshold}-unit threshold.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {lowStock.slice(0, 5).map((p) => (
                <li key={p.id} className="flex justify-between gap-2 text-[14px]">
                  <span className="truncate">{p.name}</span>
                  <span className={`shrink-0 font-semibold ${p.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                    {p.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[18px] font-bold">Feedback & inbox</h2>
            <Link to="/admin?tab=reviews" className="inline-flex items-center gap-1 text-[13px] font-medium text-neutral-500 hover:underline">
              Open <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <dl className="flex flex-col gap-3 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Total product reviews</dt>
              <dd className="font-semibold">{reviews.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Hidden reviews</dt>
              <dd className="font-semibold">{reviews.filter((r) => r.hidden).length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Open support messages</dt>
              <dd className="font-semibold">{analytics.openTickets}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-500">Top category</dt>
              <dd className="font-semibold">{analytics.topCategories[0]?.[0] ?? '–'}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}
