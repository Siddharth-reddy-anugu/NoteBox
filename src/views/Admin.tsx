'use client'

import {
  BarChart3,
  Boxes,
  FileText,
  MessageSquare,
  Package,
  Repeat,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Wrench,
} from 'lucide-react'
import AdminOverview from '../components/admin/AdminOverview'
import { AdminInventory, AdminProducts } from '../components/admin/AdminProducts'
import { AdminDelivery, AdminOrders } from '../components/admin/AdminOrdersDelivery'
import { AdminCustomers, AdminKits, AdminSubscriptions } from '../components/admin/AdminCustomersKitsSubs'
import { AdminContent, AdminCoupons, AdminReviews } from '../components/admin/AdminGrowthContent'
import AdminSettings from '../components/admin/AdminSettings'
import { useAuth } from '../context/AuthContext'
import { Link, useLocation } from '../lib/router'
import type { AdminModuleKey } from '../types'

const TABS: { id: AdminModuleKey; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Analytics', icon: BarChart3 },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'kits', label: 'Custom Kits', icon: Wrench },
  { id: 'subscriptions', label: 'Subscriptions', icon: Repeat },
  { id: 'coupons', label: 'Offers & Coupons', icon: Tag },
  { id: 'reviews', label: 'Reviews & Feedback', icon: MessageSquare },
  { id: 'content', label: 'Website Content', icon: FileText },
  { id: 'delivery', label: 'Delivery', icon: Truck },
  { id: 'settings', label: 'Settings & Roles', icon: Settings },
]

export default function Admin() {
  const { user, loading } = useAuth()
  const { params } = useLocation()
  const tab = (TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'overview') as AdminModuleKey

  if (loading) return <div className="wrap py-28 text-center text-neutral-500">Loading…</div>
  if (!user || user.role !== 'admin') {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Admins only</p>
        <p className="mt-3 text-neutral-500">You need an admin account to open this page.</p>
        <Link to="/login?next=%2Fadmin" className="btn btn-primary mt-8">
          Log in
        </Link>
      </div>
    )
  }

  const current = TABS.find((t) => t.id === tab) ?? TABS[0]

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">NoteBox Admin Portal</p>
          <h1 className="section-title">{current.label}</h1>
        </div>
        <Link to="/shop" className="btn btn-outline btn-sm">
          View live store
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        {/* Mobile horizontal tabs */}
        <nav aria-label="Admin sections" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 lg:hidden">
          {TABS.map(({ id, label, icon: Icon }) => (
            <Link
              key={id}
              to={`/admin?tab=${id}`}
              className={`chip shrink-0 !px-4 !py-2 ${tab === id ? 'chip-active' : ''}`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop sidebar */}
        <aside className="hidden lg:block">
          <nav aria-label="Admin sections" className="panel sticky top-[120px] flex flex-col gap-1.5 !p-3">
            {TABS.map(({ id, label, icon: Icon }, i) => {
              const active = tab === id
              return (
                <Link
                  key={id}
                  to={`/admin?tab=${id}`}
                  className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[14px] font-medium transition ${
                    active
                      ? 'bg-ink text-white shadow-sm dark:bg-white dark:text-ink'
                      : 'text-neutral-700 hover:bg-cream dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                      active ? 'bg-white/15 text-[#ffd36b] dark:bg-ink/10 dark:text-violet-600' : `nb-chip nb-tone-${i % 6}`
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? '' : 'nb-chip-icon'}`} />
                  </span>
                  {label}
                </Link>
              )
            })}
          </nav>
        </aside>

        <div className="min-w-0">
          {tab === 'overview' && <AdminOverview />}
          {tab === 'products' && <AdminProducts />}
          {tab === 'orders' && <AdminOrders />}
          {tab === 'inventory' && <AdminInventory />}
          {tab === 'customers' && <AdminCustomers />}
          {tab === 'kits' && <AdminKits />}
          {tab === 'subscriptions' && <AdminSubscriptions />}
          {tab === 'coupons' && <AdminCoupons />}
          {tab === 'reviews' && <AdminReviews />}
          {tab === 'content' && <AdminContent />}
          {tab === 'delivery' && <AdminDelivery />}
          {tab === 'settings' && <AdminSettings />}
        </div>
      </div>
    </div>
  )
}
