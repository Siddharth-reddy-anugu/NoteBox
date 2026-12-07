'use client'

import { Check, Eye, RotateCcw, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import Modal from '../Modal'
import { StatusPill } from '../OrderCard'
import { useAuth } from '../../context/AuthContext'
import { useStore } from '../../context/StoreContext'
import { DEFAULT_KIT_CONFIG, KIT_COLOR_OPTIONS } from '../../data/adminDefaults'
import { fetchSupabaseProfiles } from '../../lib/supabaseDb'
import { formatDate, money } from '../../lib/utils'
import type { CustomerMeta, KitBoxConfig, SubStatus, User } from '../../types'

interface CustomerRow {
  email: string
  name: string
  orders: number
  spent: number
  subs: number
  last: string
  tag: CustomerMeta['tag']
  note: string
}

export function AdminCustomers() {
  const { localUsers, mode } = useAuth()
  const { orders, subs, customerMeta, saveCustomerMeta, toast } = useStore()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CustomerRow | null>(null)
  const [note, setNote] = useState('')
  const [tag, setTag] = useState<CustomerMeta['tag']>('Standard')
  const [dbUsers, setDbUsers] = useState<User[]>([])

  useEffect(() => {
    if (mode !== 'supabase') return
    fetchSupabaseProfiles().then((list) => {
      if (list) setDbUsers(list)
    })
  }, [mode])

  const rows = useMemo<CustomerRow[]>(() => {
    const map = new Map<string, CustomerRow>()
    const ensure = (email: string, name = '') => {
      const key = email.toLowerCase()
      const existing = map.get(key)
      if (existing) {
        if (!existing.name && name) existing.name = name
        return existing
      }
      const meta = customerMeta[key]
      const row: CustomerRow = {
        email,
        name: name || email.split('@')[0],
        orders: 0,
        spent: 0,
        subs: 0,
        last: '',
        tag: meta?.tag ?? 'Standard',
        note: meta?.note ?? '',
      }
      map.set(key, row)
      return row
    }

    ;(mode === 'supabase' ? dbUsers : localUsers()).forEach((u) => ensure(u.email, u.name))
    orders.forEach((o) => {
      const r = ensure(o.email, o.address.fullName)
      if (o.status !== 'cancelled') {
        r.orders += 1
        r.spent += o.total
      }
      if (!r.last || o.createdAt > r.last) r.last = o.createdAt
    })
    subs.forEach((s) => {
      const r = ensure(s.email)
      if (s.status === 'active') r.subs += 1
    })

    return [...map.values()].sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name))
  }, [mode, dbUsers, localUsers, orders, subs, customerMeta])

  const filtered = rows.filter(
    (r) => !search || `${r.name} ${r.email} ${r.tag}`.toLowerCase().includes(search.toLowerCase()),
  )

  const openCustomer = (c: CustomerRow) => {
    setSelected(c)
    setTag(c.tag)
    setNote(c.note)
  }

  const saveMeta = () => {
    if (!selected) return
    saveCustomerMeta({ email: selected.email, tag, note })
    setSelected(null)
    toast('Customer profile updated')
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-[14px] text-neutral-500">
          <Users className="h-4 w-4" /> {rows.length} registered & ordering customers
        </p>
        <input
          className="input !w-64 !py-2.5"
          placeholder="Search name, email or tag…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="panel py-12 text-center text-neutral-500">No customers match your search.</div>
      ) : (
        <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
          <table className="w-full min-w-[740px] text-left text-[14px]">
            <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
              <tr>
                <th className="p-4">Customer</th>
                <th className="p-4">Segment</th>
                <th className="p-4">Orders</th>
                <th className="p-4">Active subs</th>
                <th className="p-4">Total spent</th>
                <th className="p-4">Last order</th>
                <th className="p-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.email} className="border-t border-neutral-200/80 dark:border-neutral-800">
                  <td className="p-4">
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-[12px] text-neutral-500">{c.email}</p>
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                        c.tag === 'VIP'
                          ? 'bg-[#ffd36b] text-ink'
                          : c.tag === 'Blocked'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                      }`}
                    >
                      {c.tag}
                    </span>
                  </td>
                  <td className="p-4">{c.orders}</td>
                  <td className="p-4">{c.subs}</td>
                  <td className="p-4 font-semibold">{money(c.spent)}</td>
                  <td className="p-4 text-neutral-500">{c.last ? formatDate(c.last) : '–'}</td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => openCustomer(c)}
                      className="rounded-full p-2 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      aria-label={`Manage ${c.email}`}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected ? selected.name : ''} wide>
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="c-tag">
                  Customer segment
                </label>
                <select id="c-tag" value={tag} onChange={(e) => setTag(e.target.value as CustomerMeta['tag'])} className="input">
                  <option value="Standard">Standard</option>
                  <option value="VIP">VIP</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="c-note">
                  Internal CRM note
                </label>
                <input
                  id="c-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Preferences or support notes…"
                  className="input"
                />
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-[15px] font-bold">Order history</h3>
              {orders.filter((o) => o.email.toLowerCase() === selected.email.toLowerCase()).length === 0 ? (
                <p className="text-[14px] text-neutral-500">No orders placed yet.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {orders
                    .filter((o) => o.email.toLowerCase() === selected.email.toLowerCase())
                    .map((o) => (
                      <li key={o.id} className="flex items-center justify-between rounded-2xl border border-neutral-200 px-4 py-2.5 text-[14px] dark:border-neutral-800">
                        <div>
                          <span className="font-semibold">{o.id}</span>
                          <span className="ml-2 text-neutral-500">{formatDate(o.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusPill status={o.status} />
                          <span className="font-semibold">{money(o.total)}</span>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            <button onClick={saveMeta} className="btn btn-primary w-full">
              Save customer profile
            </button>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function AdminKits() {
  const { kitConfig, saveKitConfig, resetKitConfig, orders, products, toast } = useStore()
  const [draft, setDraft] = useState(kitConfig)

  const kitOrders = orders.flatMap((o) =>
    o.lines
      .filter((l) => l.kind === 'kit' || l.kind === 'study')
      .map((l) => ({ orderId: o.id, email: o.email, createdAt: o.createdAt, status: o.status, line: l })),
  )

  const updateBox = (id: string, patch: Partial<KitBoxConfig>) => {
    setDraft((prev) => ({
      ...prev,
      boxes: prev.boxes.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }))
  }

  const toggleColor = (colorId: string) => {
    setDraft((prev) => {
      const exists = prev.enabledColors.includes(colorId)
      if (exists && prev.enabledColors.length === 1) {
        toast('At least one box colour must remain enabled.', 'error')
        return prev
      }
      return {
        ...prev,
        enabledColors: exists ? prev.enabledColors.filter((c) => c !== colorId) : [...prev.enabledColors, colorId],
      }
    })
  }

  const save = () => {
    if (!draft.boxes.some((b) => b.enabled)) return toast('Keep at least one box size enabled.', 'error')
    saveKitConfig(draft)
    toast('Custom kit settings saved')
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="panel">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[20px] font-bold">Custom Kit Builder configuration</h2>
            <p className="text-[13px] text-neutral-500">Changes apply immediately to the live Custom Kit Builder</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => {
                resetKitConfig()
                setDraft(DEFAULT_KIT_CONFIG)
                toast('Reset to default kit settings')
              }}
              className="btn btn-outline btn-sm"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button onClick={save} className="btn btn-primary btn-sm">
              Save kit settings
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {draft.boxes.map((b) => (
            <div key={b.id} className="rounded-[24px] border border-neutral-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-center justify-between">
                <input
                  value={b.name}
                  onChange={(e) => updateBox(b.id, { name: e.target.value })}
                  className="bg-transparent text-[18px] font-bold focus:outline-none"
                />
                <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold">
                  <input
                    type="checkbox"
                    checked={b.enabled}
                    onChange={(e) => updateBox(b.id, { enabled: e.target.checked })}
                    className="h-4 w-4 accent-ink"
                  />
                  Active
                </label>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Slots</label>
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={b.slots}
                    onChange={(e) => updateBox(b.id, { slots: Math.max(2, Number(e.target.value)) })}
                    className="input !px-3.5 !py-2"
                  />
                </div>
                <div>
                  <label className="label">Box fee ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={b.price}
                    onChange={(e) => updateBox(b.id, { price: Math.max(0, Number(e.target.value)) })}
                    className="input !px-3.5 !py-2"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="kit-disc">
              Full box discount (%)
            </label>
            <input
              id="kit-disc"
              type="number"
              min={0}
              max={50}
              value={draft.fullBoxDiscount}
              onChange={(e) => setDraft({ ...draft, fullBoxDiscount: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="kit-lbl">
              Personalised label fee ($)
            </label>
            <input
              id="kit-lbl"
              type="number"
              min={0}
              step="0.5"
              value={draft.labelPrice}
              onChange={(e) => setDraft({ ...draft, labelPrice: Math.max(0, Number(e.target.value)) })}
              className="input"
            />
          </div>
          <div>
            <p className="label">Enabled box colours</p>
            <div className="flex flex-wrap gap-3 pt-1">
              {KIT_COLOR_OPTIONS.map((c) => {
                const on = draft.enabledColors.includes(c.id)
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleColor(c.id)}
                    aria-label={c.name}
                    style={{ background: c.hex }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${
                      on ? 'border-ink ring-2 ring-violet-400 ring-offset-2' : 'border-neutral-300 opacity-40'
                    }`}
                  >
                    {on && <Check className={`h-4 w-4 ${c.id === 'ink' ? 'text-white' : 'text-ink'}`} />}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2 className="mb-4 text-[20px] font-bold">Custom & Smart Study Kit orders ({kitOrders.length})</h2>
        {kitOrders.length === 0 ? (
          <p className="text-[14px] text-neutral-500">No custom or study kits ordered yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {kitOrders.map(({ orderId, email, createdAt, status, line }) => (
              <li
                key={`${orderId}-${line.lineId}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 px-5 py-3.5 text-[14px] dark:border-neutral-800"
              >
                <div>
                  <p className="font-semibold">
                    {line.name} <span className="text-neutral-500">· {orderId}</span>
                  </p>
                  <p className="text-[12px] text-neutral-500">
                    {email} · {formatDate(createdAt)}
                    {line.details && line.details.length > 0 ? ` · ${line.details.join(', ')}` : ''}
                  </p>
                  {line.contents && line.contents.length > 0 && (
                    <p className="mt-1 text-[12px] text-neutral-600 dark:text-neutral-400">
                      Items: {line.contents.map((id) => products.find((p) => p.id === id)?.name ?? id).join(', ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={status} />
                  <span className="font-semibold">{money(line.price * line.qty)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export function AdminSubscriptions() {
  const { subs, setSubStatus, setSubNextDelivery, plans, savePlan, toast } = useStore()
  const [filter, setFilter] = useState<'all' | SubStatus>('all')

  const rows = subs.filter((s) => filter === 'all' || s.status === filter)

  return (
    <div className="flex flex-col gap-8">
      <section className="panel">
        <h2 className="mb-2 text-[20px] font-bold">Subscription plans</h2>
        <p className="mb-6 text-[13px] text-neutral-500">Adjust monthly pricing and descriptions shown on /subscriptions</p>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.id} className="rounded-[24px] border border-neutral-200 bg-white/80 p-5 dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[18px] font-bold">{p.name}</p>
                {p.highlight && <span className="badge-olive">Popular</span>}
              </div>
              <div className="mt-4">
                <label className="label">Monthly price ($)</label>
                <input
                  type="number"
                  min={1}
                  value={p.monthly}
                  onChange={(e) => savePlan({ ...p, monthly: Math.max(1, Number(e.target.value)) })}
                  className="input !py-2"
                />
              </div>
              <div className="mt-3">
                <label className="label">Tagline</label>
                <input
                  value={p.blurb}
                  onChange={(e) => savePlan({ ...p, blurb: e.target.value })}
                  className="input !py-2 text-[13px]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold">Active & past subscribers ({subs.length})</h2>
          <div className="flex gap-2">
            {(['all', 'active', 'paused', 'cancelled'] as const).map((s) => (
              <button key={s} onClick={() => setFilter(s)} className={`chip capitalize ${filter === s ? 'chip-active' : ''}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="panel py-12 text-center text-neutral-500">No subscriptions in this view yet.</div>
        ) : (
          <div className="overflow-x-auto rounded-[28px] border border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-neutral-900/80">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <thead className="bg-cream/80 text-[12px] uppercase tracking-wider text-neutral-500 dark:bg-neutral-900">
                <tr>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Plan</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Next box</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="border-t border-neutral-200/80 dark:border-neutral-800">
                    <td className="p-4 font-medium">{s.email}</td>
                    <td className="p-4">
                      {s.planName} <span className="text-neutral-500">({s.interval})</span>
                    </td>
                    <td className="p-4 font-semibold">{money(s.price)}</td>
                    <td className="p-4">
                      {s.status === 'active' ? (
                        <input
                          type="date"
                          value={s.nextDelivery.slice(0, 10)}
                          onChange={(e) => {
                            if (e.target.value) {
                              setSubNextDelivery(s.id, new Date(e.target.value).toISOString())
                              toast('Next delivery date updated')
                            }
                          }}
                          className="rounded-full border border-neutral-300 bg-transparent px-3 py-1 text-[13px] dark:border-neutral-700"
                        />
                      ) : (
                        '–'
                      )}
                    </td>
                    <td className="p-4">
                      <select
                        value={s.status}
                        onChange={(e) => {
                          setSubStatus(s.id, e.target.value as SubStatus)
                          toast(`Subscription ${e.target.value}`)
                        }}
                        aria-label={`Status for ${s.planName}`}
                        className="rounded-full border border-neutral-300 bg-transparent px-3 py-1.5 text-[13px] capitalize dark:border-neutral-700"
                      >
                        {['active', 'paused', 'cancelled'].map((x) => (
                          <option key={x} value={x} className="text-ink">
                            {x}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
