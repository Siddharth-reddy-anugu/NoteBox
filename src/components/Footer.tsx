'use client'

import { Link } from '../lib/router'

const cols = [
  {
    title: 'Shop',
    links: [
      { to: '/shop', label: 'All products' },
      { to: '/shop?cat=Notebooks', label: 'Notebooks' },
      { to: '/shop?cat=Pens%20%26%20Pencils', label: 'Pens & pencils' },
      { to: '/shop?cat=Gift%20Sets', label: 'Gift sets' },
    ],
  },
  {
    title: 'Make it yours',
    links: [
      { to: '/kit-builder', label: 'Custom Kit Builder' },
      { to: '/study-kit', label: 'Smart Study Kit' },
      { to: '/mystery-box', label: 'Mystery Box' },
      { to: '/subscriptions', label: 'Subscriptions' },
    ],
  },
  {
    title: 'Account',
    links: [
      { to: '/dashboard', label: 'My dashboard' },
      { to: '/wishlist', label: 'Wishlist & collections' },
      { to: '/cart', label: 'Cart' },
      { to: '/login', label: 'Log in' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="nb-wash mt-24 border-t border-neutral-200 bg-cream dark:border-neutral-800 dark:bg-neutral-950">
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="text-[26px] font-bold">NoteBox</p>
          <p className="mt-4 max-w-sm text-neutral-600 dark:text-neutral-400">
            Modern stationery and custom kits for students, makers and planners. Free shipping on orders over $50.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="eyebrow mb-5">{c.title}</p>
            <ul className="flex flex-col gap-3">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap border-t border-neutral-200 py-6 text-[14px] text-neutral-500 dark:border-neutral-800">
        © {new Date().getFullYear()} NoteBox. All rights reserved.
      </div>
    </footer>
  )
}
