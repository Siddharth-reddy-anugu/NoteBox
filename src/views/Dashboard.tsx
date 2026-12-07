'use client'

import { useState } from 'react'
import AddressForm from '../components/AddressForm'
import OrderCard from '../components/OrderCard'
import ProductCard from '../components/ProductCard'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { EMPTY_ADDRESS, validateAddress } from '../lib/address'
import { Link, navigate, useLocation } from '../lib/router'
import { formatDate, money } from '../lib/utils'
import type { Address } from '../types'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'orders', label: 'Orders' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'profile', label: 'Profile' },
]

function ProfileTab() {
  const { user, updateName } = useAuth()
  const { address, saveAddress, toast } = useStore()
  const [name, setName] = useState(user?.name ?? '')
  const [addr, setAddr] = useState<Address>(address ?? { ...EMPTY_ADDRESS, fullName: user?.name ?? '' })
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (!user) return null

  const save = async () => {
    const errs = validateAddress(addr)
    setErrors(errs)
    await updateName(name)
    if (Object.keys(errs).length === 0) {
      saveAddress(addr)
      toast('Profile saved')
    } else toast('Name saved. Fix the highlighted address fields to save your address.', 'error')
  }

  return (
    <div className="grid max-w-3xl gap-8">
      <section className="panel">
        <h2 className="mb-5 text-[22px] font-bold">Account</h2>
        <label className="label" htmlFor="pname">
          Name
        </label>
        <input id="pname" className="input mb-4" value={name} onChange={(e) => setName(e.target.value)} />
        <label className="label">Email</label>
        <input className="input opacity-60" value={user.email} disabled />
      </section>
      <section className="panel">
        <h2 className="mb-5 text-[22px] font-bold">Default delivery address</h2>
        <AddressForm value={addr} onChange={setAddr} errors={errors} />
      </section>
      <button onClick={save} className="btn btn-primary w-fit">
        Save changes
      </button>
    </div>
  )
}

export default function Dashboard() {
  const { user, loading, logout } = useAuth()
  const { myOrders, mySubs, setSubStatus, wishlist, collections, products } = useStore()
  const { params } = useLocation()
  const tab = TABS.some((t) => t.id === params.get('tab')) ? (params.get('tab') as string) : 'overview'

  if (loading) return <div className="wrap py-28 text-center text-neutral-500">Loading…</div>
  if (!user) {
    return (
      <div className="wrap py-28 text-center">
        <p className="text-[32px] font-bold">Log in to see your dashboard</p>
        <Link to="/login?next=%2Fdashboard" className="btn btn-primary mt-8">
          Log in
        </Link>
      </div>
    )
  }

  const spent = myOrders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0)
  const activeSubs = mySubs.filter((s) => s.status === 'active').length
  const recommended = products.filter((p) => p.featured && !wishlist.includes(p.id)).slice(0, 4)

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">My account</p>
          <h1 className="section-title">Hi, {user.name.split(' ')[0]}</h1>
        </div>
        <div className="flex gap-3">
          {user.role === 'admin' && (
            <Link to="/admin" className="btn btn-outline btn-sm">
              Admin dashboard
            </Link>
          )}
          {user.role === 'delivery' && (
            <Link to="/delivery" className="btn btn-outline btn-sm">
              Delivery dashboard
            </Link>
          )}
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

      <div className="mb-10 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <Link key={t.id} to={`/dashboard?tab=${t.id}`} className={`chip shrink-0 !px-6 !py-2.5 ${tab === t.id ? 'chip-active' : ''}`}>
            {t.label}
          </Link>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Orders', value: String(myOrders.length) },
              { label: 'Total spent', value: money(spent) },
              { label: 'Active subscriptions', value: String(activeSubs) },
              { label: 'Saved items', value: String(wishlist.length + collections.reduce((s, c) => s + c.productIds.length, 0)) },
            ].map((s) => (
              <div key={s.label} className="panel !p-6">
                <p className="text-[13px] text-neutral-500">{s.label}</p>
                <p className="mt-2 text-[32px] font-bold">{s.value}</p>
              </div>
            ))}
          </div>

          <h2 className="mb-5 mt-12 text-[24px] font-bold">Recent orders</h2>
          {myOrders.length === 0 ? (
            <p className="text-neutral-500">
              No orders yet.{' '}
              <Link to="/shop" className="underline">
                Start shopping
              </Link>
            </p>
          ) : (
            <div className="flex flex-col gap-5">
              {myOrders.slice(0, 2).map((o) => (
                <OrderCard key={o.id} order={o} />
              ))}
            </div>
          )}

          {recommended.length > 0 && (
            <>
              <h2 className="mb-6 mt-14 text-[24px] font-bold">Picked for you</h2>
              <div className="grid grid-cols-1 gap-x-[25px] gap-y-[45px] sm:grid-cols-2 xl:grid-cols-4">
                {recommended.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'orders' &&
        (myOrders.length === 0 ? (
          <p className="text-neutral-500">You have not placed any orders yet.</p>
        ) : (
          <div className="flex flex-col gap-5">
            {myOrders.map((o) => (
              <OrderCard key={o.id} order={o} />
            ))}
          </div>
        ))}

      {tab === 'subscriptions' &&
        (mySubs.length === 0 ? (
          <div className="py-10">
            <p className="text-neutral-500">You do not have a subscription yet.</p>
            <Link to="/subscriptions" className="btn btn-primary mt-6">
              See plans
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {mySubs.map((s) => (
              <article key={s.id} className="panel">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[22px] font-bold">{s.planName}</p>
                    <p className="text-[14px] text-neutral-500">
                      {money(s.price)} {s.interval === 'monthly' ? 'every month' : 'every 3 months'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[12px] font-semibold capitalize ${
                      s.status === 'active' ? 'bg-green-100 text-green-800' : s.status === 'paused' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
                <p className="mt-4 text-[14px] text-neutral-600 dark:text-neutral-300">
                  Started {formatDate(s.startedAt)}
                  {s.status === 'active' && <> · Next box {formatDate(s.nextDelivery)}</>}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {s.status === 'active' && (
                    <button onClick={() => setSubStatus(s.id, 'paused')} className="btn btn-outline btn-sm">
                      Pause
                    </button>
                  )}
                  {s.status === 'paused' && (
                    <button onClick={() => setSubStatus(s.id, 'active')} className="btn btn-primary btn-sm">
                      Resume
                    </button>
                  )}
                  {s.status !== 'cancelled' && (
                    <button
                      onClick={() => window.confirm('Cancel this subscription?') && setSubStatus(s.id, 'cancelled')}
                      className="btn btn-outline btn-sm"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ))}

      {tab === 'profile' && <ProfileTab />}
    </div>
  )
}
