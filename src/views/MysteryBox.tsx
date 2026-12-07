'use client'

import { Gift, ShieldCheck, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { MYSTERY_THEMES, MYSTERY_TIERS } from '../data/plans'
import { Link, navigate } from '../lib/router'
import { money } from '../lib/utils'

export default function MysteryBox() {
  const { addLine } = useStore()
  const [tierId, setTierId] = useState('adventurer')
  const [theme, setTheme] = useState('any')
  const [qty, setQty] = useState(1)

  const tier = MYSTERY_TIERS.find((t) => t.id === tierId) ?? MYSTERY_TIERS[1]
  const themeLabel = MYSTERY_THEMES.find((t) => t.id === theme)?.label ?? 'Surprise me'

  const add = () => {
    addLine({
      kind: 'mystery',
      name: `Mystery Box · ${tier.name}`,
      price: tier.price,
      qty,
      tier: tier.id,
      theme,
      details: [`${tier.items} items`, `Theme: ${themeLabel}`, `Retail value at least ${money(Math.round(tier.price * tier.valueMultiplier))}`],
    })
    navigate('/cart')
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div>
          <p className="eyebrow mb-3">Mystery Stationery Box</p>
          <h1 className="section-title">Pay less. Get more. Be surprised.</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            Every box is packed with handpicked items worth more than the price you pay. We never repeat an item inside a box, and you
            unlock the reveal from your dashboard once your order is placed.
          </p>
          <ul className="mt-8 flex flex-col gap-4">
            {[
              { icon: ShieldCheck, text: 'Retail value guaranteed above the box price' },
              { icon: Sparkles, text: 'Pick a theme or let us surprise you completely' },
              { icon: Gift, text: 'Great as a gift: it arrives in a sealed box' },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                  <Icon className="h-5 w-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex aspect-square max-h-[480px] items-center justify-center rounded-[48px] bg-olive">
          <div className="flex h-[55%] w-[55%] rotate-[-6deg] items-center justify-center rounded-[36px] bg-ink text-center text-white shadow-2xl">
            <div>
              <p className="text-[96px] font-bold leading-none">?</p>
              <p className="mt-2 text-[13px] uppercase tracking-[0.2em] text-white/60">Open me</p>
            </div>
          </div>
        </div>
      </div>

      <section className="mt-20">
        <h2 className="section-title mb-8">Choose your box</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {MYSTERY_TIERS.map((t) => {
            const active = tierId === t.id
            return (
              <button
                key={t.id}
                onClick={() => setTierId(t.id)}
                className={`rounded-[32px] border p-8 text-left transition ${
                  active ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink' : 'border-neutral-300 hover:border-ink dark:border-neutral-700'
                }`}
              >
                <p className="text-[22px] font-bold">{t.name}</p>
                <p className="mt-3 text-[40px] font-bold">{money(t.price)}</p>
                <p className={`mt-1 text-[14px] ${active ? 'opacity-70' : 'text-neutral-500'}`}>
                  {t.items} items · worth {money(Math.round(t.price * t.valueMultiplier))}+
                </p>
                <p className={`mt-5 text-[14px] ${active ? 'opacity-80' : 'text-neutral-600 dark:text-neutral-400'}`}>{t.blurb}</p>
              </button>
            )
          })}
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="label !pl-0">Theme</p>
            <div className="flex flex-wrap gap-2">
              {MYSTERY_THEMES.map((t) => (
                <button key={t.id} onClick={() => setTheme(t.id)} className={`chip ${theme === t.id ? 'chip-active' : ''}`}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-neutral-300 dark:border-neutral-700">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease" className="px-4 py-3">
                −
              </button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(10, q + 1))} aria-label="Increase" className="px-4 py-3">
                +
              </button>
            </div>
            <button onClick={add} className="btn btn-primary">
              Add to cart · {money(tier.price * qty)}
            </button>
          </div>
        </div>
        <p className="mt-6 text-[14px] text-neutral-500">
          Already ordered one? Open it from your{' '}
          <Link to="/dashboard?tab=orders" className="underline">
            order history
          </Link>
          .
        </p>
      </section>
    </div>
  )
}
