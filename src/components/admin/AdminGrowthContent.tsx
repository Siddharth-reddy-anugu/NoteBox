'use client'

import { Eye, EyeOff, MessageSquare, Plus, RotateCcw, Tag, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import Stars from '../Stars'
import { useStore } from '../../context/StoreContext'
import { DEFAULT_SITE_CONTENT } from '../../data/adminDefaults'
import { formatDate, money } from '../../lib/utils'
import type { Coupon } from '../../types'

export function AdminCoupons() {
  const { coupons, saveCoupon, deleteCoupon, toast } = useStore()
  const [form, setForm] = useState<Coupon>({ code: '', percent: 15, label: '', active: true, minOrder: undefined })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const code = form.code.trim().toUpperCase()
    if (code.length < 3) return toast('Enter a coupon code (at least 3 characters).', 'error')
    if (form.percent <= 0 || form.percent > 90) return toast('Discount must be between 1% and 90%.', 'error')
    saveCoupon({
      ...form,
      code,
      label: form.label.trim() || `${form.percent}% off your order`,
    })
    setForm({ code: '', percent: 15, label: '', active: true, minOrder: undefined })
    toast(`Coupon ${code} saved`)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <form onSubmit={submit} className="panel h-fit">
        <div className="mb-5 flex items-center gap-2.5">
          <Tag className="h-5 w-5" />
          <h2 className="text-[20px] font-bold">Create or update offer</h2>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="c-code">
              Coupon code
            </label>
            <input
              id="c-code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="SPRING25"
              className="input uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="c-pct">
                Discount (%)
              </label>
              <input
                id="c-pct"
                type="number"
                min={1}
                max={90}
                value={form.percent}
                onChange={(e) => setForm({ ...form, percent: Number(e.target.value) })}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="c-min">
                Min order ($)
              </label>
              <input
                id="c-min"
                type="number"
                min={0}
                placeholder="Optional"
                value={form.minOrder ?? ''}
                onChange={(e) => setForm({ ...form, minOrder: e.target.value ? Number(e.target.value) : undefined })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="c-lbl">
              Customer description
            </label>
            <input
              id="c-lbl"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="15% spring stationery sale"
              className="input"
            />
          </div>
          <button type="submit" className="btn btn-primary mt-2 w-full">
            <Plus className="h-4 w-4" /> Save coupon
          </button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <h2 className="text-[20px] font-bold">Active & paused promo codes ({coupons.length})</h2>
        {coupons.map((c) => (
          <div
            key={c.code}
            className="panel flex flex-wrap items-center justify-between gap-4 !p-5"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-[#fff3d6] px-3.5 py-1 font-mono text-[14px] font-bold text-ink">
                  {c.code}
                </span>
                <span className="text-[16px] font-bold">{c.percent}% off</span>
                {c.minOrder && <span className="text-[12px] text-neutral-500">Min {money(c.minOrder)}</span>}
              </div>
              <p className="mt-1.5 text-[14px] text-neutral-600 dark:text-neutral-400">{c.label}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  saveCoupon({ ...c, active: !c.active })
                  toast(`${c.code} ${c.active ? 'paused' : 'activated'}`)
                }}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold ${
                  c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                {c.active ? 'Active' : 'Paused'}
              </button>
              <button
                onClick={() => {
                  deleteCoupon(c.code)
                  toast(`${c.code} deleted`)
                }}
                aria-label={`Delete ${c.code}`}
                className="rounded-full p-2 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function AdminReviews() {
  const {
    reviews,
    products,
    toggleReviewHidden,
    replyToReview,
    deleteReview,
    supportMessages,
    updateSupportMessage,
    toast,
  } = useStore()
  const [ratingFilter, setRatingFilter] = useState<'all' | '5' | 'low'>('all')
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})

  const rows = reviews.filter((r) => {
    if (ratingFilter === '5' && r.rating < 5) return false
    if (ratingFilter === 'low' && r.rating > 3) return false
    return true
  })

  return (
    <div className="flex flex-col gap-10">
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold">Product reviews ({reviews.length})</h2>
            <p className="text-[13px] text-neutral-500">Moderate visibility or reply publicly on product pages</p>
          </div>
          <div className="flex gap-2">
            {[
              { id: 'all', label: 'All ratings' },
              { id: '5', label: '5★ only' },
              { id: 'low', label: '3★ & under' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setRatingFilter(f.id as typeof ratingFilter)}
                className={`chip ${ratingFilter === f.id ? 'chip-active' : ''}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {rows.map((r) => {
            const prodName = products.find((p) => p.id === r.productId)?.name ?? r.productId
            const replyValue = replyDrafts[r.id] ?? r.adminReply ?? ''
            return (
              <div key={r.id} className={`panel !p-5 ${r.hidden ? 'opacity-65' : ''}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-semibold">{r.name}</span>
                      <span className="text-[13px] text-neutral-500">on {prodName}</span>
                      <span className="text-[12px] text-neutral-400">{formatDate(r.createdAt)}</span>
                      {r.hidden && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Hidden
                        </span>
                      )}
                    </div>
                    <Stars rating={r.rating} className="mt-1 !text-[14px]" />
                    <p className="mt-2 text-[14px] text-neutral-700 dark:text-neutral-300">{r.text}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        toggleReviewHidden(r.id)
                        toast(r.hidden ? 'Review published' : 'Review hidden')
                      }}
                      className="btn btn-outline btn-sm !px-3.5 !py-1.5 !text-[12px]"
                    >
                      {r.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {r.hidden ? 'Show' : 'Hide'}
                    </button>
                    <button
                      onClick={() => {
                        deleteReview(r.id)
                        toast('Review deleted')
                      }}
                      className="rounded-full p-2 text-red-600 hover:bg-red-50"
                      aria-label="Delete review"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    value={replyValue}
                    onChange={(e) => setReplyDrafts({ ...replyDrafts, [r.id]: e.target.value })}
                    placeholder="Write an official NoteBox reply…"
                    className="input flex-1 !py-2 text-[13px]"
                  />
                  <button
                    onClick={() => {
                      replyToReview(r.id, replyValue)
                      toast('Reply saved')
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    Save reply
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <div className="mb-4 flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5" />
          <h2 className="text-[20px] font-bold">Customer feedback & support inbox ({supportMessages.length})</h2>
        </div>
        {supportMessages.length === 0 ? (
          <p className="text-[14px] text-neutral-500">
            Messages sent through the Support page will appear here for triage.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {supportMessages.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800"
              >
                <div>
                  <p className="font-semibold">
                    {m.name} <span className="text-[13px] font-normal text-neutral-500">({m.email})</span>
                  </p>
                  <p className="mt-1 text-[14px] text-neutral-700 dark:text-neutral-300">{m.message}</p>
                  <p className="mt-1 text-[12px] text-neutral-400">{formatDate(m.createdAt)}</p>
                </div>
                <button
                  onClick={() => {
                    updateSupportMessage(m.id, { status: m.status === 'open' ? 'resolved' : 'open' })
                    toast('Ticket status updated')
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold ${
                    m.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {m.status === 'resolved' ? 'Resolved' : 'Open'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

export function AdminContent() {
  const { siteContent, saveSiteContent, resetSiteContent, toast } = useStore()
  const [draft, setDraft] = useState(siteContent)

  const save = (e: FormEvent) => {
    e.preventDefault()
    saveSiteContent(draft)
    toast('Website content published')
  }

  return (
    <form onSubmit={save} className="panel flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold">Website Content Management</h2>
          <p className="text-[13px] text-neutral-500">Update live copy on the landing page, About Us, and Support pages</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              resetSiteContent()
              setDraft(DEFAULT_SITE_CONTENT)
              toast('Content reset to defaults')
            }}
            className="btn btn-outline btn-sm"
          >
            <RotateCcw className="h-4 w-4" /> Reset defaults
          </button>
          <button type="submit" className="btn btn-primary btn-sm">
            Publish changes
          </button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="wc-badge">
            Hero badge
          </label>
          <input
            id="wc-badge"
            value={draft.heroBadge}
            onChange={(e) => setDraft({ ...draft, heroBadge: e.target.value })}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="wc-email">
            Support contact email
          </label>
          <input
            id="wc-email"
            type="email"
            value={draft.supportEmail}
            onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
            className="input"
          />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="wc-headline">
            Landing hero headline
          </label>
          <input
            id="wc-headline"
            value={draft.heroHeadline}
            onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
            className="input"
          />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="wc-sub">
            Landing hero subtitle
          </label>
          <textarea
            id="wc-sub"
            rows={2}
            value={draft.heroSubtitle}
            onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
            className="input-area"
          />
        </div>
        <div>
          <label className="label" htmlFor="wc-cta1">
            Primary CTA button
          </label>
          <input
            id="wc-cta1"
            value={draft.heroPrimaryCta}
            onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="wc-cta2">
            Secondary CTA button
          </label>
          <input
            id="wc-cta2"
            value={draft.heroSecondaryCta}
            onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })}
            className="input"
          />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="wc-about-h">
            About Us headline
          </label>
          <input
            id="wc-about-h"
            value={draft.aboutHeadline}
            onChange={(e) => setDraft({ ...draft, aboutHeadline: e.target.value })}
            className="input"
          />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="wc-about-d">
            About Us story
          </label>
          <textarea
            id="wc-about-d"
            rows={3}
            value={draft.aboutDescription}
            onChange={(e) => setDraft({ ...draft, aboutDescription: e.target.value })}
            className="input-area"
          />
        </div>
      </div>
    </form>
  )
}
