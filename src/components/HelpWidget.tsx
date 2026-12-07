'use client'

import { MessageCircle, ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'

const FAQ = [
  { q: 'How long does shipping take?', a: 'Orders ship within 2 business days and usually arrive in 3 to 6 days. Shipping is free over $50.' },
  { q: 'Can I return an item?', a: 'Yes. Unused items can be returned within 30 days for a full refund.' },
  { q: 'How do custom kits work?', a: 'Pick a box size, fill the slots with products you love and we pack it for you. Full boxes get 10% off.' },
  { q: 'Which coupons work?', a: 'Try NOTE10 for 10% off, WELCOME15 for 15% off your first order or STUDY20 for students.' },
]

const circle =
  'fixed bottom-6 z-40 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-ink text-white shadow-xl transition-transform hover:scale-105 sm:bottom-10 sm:h-[70px] sm:w-[70px] dark:bg-white dark:text-ink'

export default function HelpWidget() {
  const { cartCount } = useStore()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<number | null>(null)

  return (
    <>
      <Link to="/cart" aria-label="Open cart" className={`${circle} left-5 sm:left-10`}>
        <ShoppingBag className="h-6 w-6" />
        {cartCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-olive px-1 text-[12px] font-bold text-ink">
            {cartCount}
          </span>
        )}
      </Link>

      {open && (
        <div className="fixed bottom-[96px] right-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm rounded-[28px] border border-neutral-200 bg-white p-5 shadow-2xl sm:bottom-[124px] sm:right-10 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="mb-1 text-[18px] font-bold">Need a hand?</p>
          <p className="mb-4 text-[14px] text-neutral-500">Tap a question or email us at hello@notebox.shop.</p>
          <ul className="flex flex-col gap-2">
            {FAQ.map((f, i) => (
              <li key={f.q}>
                <button
                  onClick={() => setActive(active === i ? null : i)}
                  className="w-full rounded-2xl bg-neutral-100 px-4 py-3 text-left text-[14px] font-medium dark:bg-neutral-800"
                >
                  {f.q}
                </button>
                {active === i && <p className="px-4 pb-1 pt-2 text-[14px] text-neutral-600 dark:text-neutral-300">{f.a}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button onClick={() => setOpen((o) => !o)} aria-label="Help chat" className={`${circle} right-5 sm:right-10`}>
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-7 w-7" fill="currentColor" />}
      </button>
    </>
  )
}
