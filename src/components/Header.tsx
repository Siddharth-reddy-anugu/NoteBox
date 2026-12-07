'use client'

import { ChevronDown, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Link, navigate, useLocation, withQuery } from '../lib/router'
import { useTheme } from '../lib/theme'

const KIT_LINKS = [
  { to: '/kit-builder', label: 'Custom Kit Builder' },
  { to: '/study-kit', label: 'Smart Study Kit' },
  { to: '/mystery-box', label: 'Mystery Box' },
  { to: '/subscriptions', label: 'Subscriptions' },
]

const LANDING_LINKS = [
  { to: '/features', label: 'Features' },
  { to: '/about', label: 'About Us' },
  { to: '/support', label: 'Support' },
]

const LANDING_PATHS = new Set(['/', '/about', '/features', '/support', '/login', '/signup'])

const navLink = 'relative text-[17px] font-medium hover:opacity-70 transition-opacity'

function Badge({ n }: { n: number }) {
  if (n <= 0) return null
  return (
    <span className="absolute -right-3.5 -top-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white dark:bg-white dark:text-ink">
      {n}
    </span>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const { cartCount, wishlist } = useStore()
  const [dark, toggleTheme] = useTheme()
  const loc = useLocation()
  const isHome = LANDING_PATHS.has(loc.path)
  const [q, setQ] = useState(loc.path === '/shop' ? (loc.params.get('q') ?? '') : '')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
    if (loc.path === '/shop') setQ(loc.params.get('q') ?? '')
  }, [loc])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(withQuery('/shop', { q: q.trim() }))
  }

  const dropdown =
    'invisible absolute left-1/2 top-full z-40 w-60 -translate-x-1/2 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100'
  const dropdownBox =
    'rounded-3xl border border-neutral-200 bg-white p-2 shadow-xl dark:border-neutral-800 dark:bg-neutral-900'
  const dropdownItem = 'block rounded-2xl px-4 py-3 text-[15px] hover:bg-neutral-100 dark:hover:bg-neutral-800'

  const searchBox = (
    <form onSubmit={submit} role="search" className="w-full">
      <label className="flex h-[54px] items-center rounded-full border border-neutral-300 bg-white px-7 dark:border-neutral-700 dark:bg-neutral-900 lg:h-[60px] lg:px-8">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search stationery…"
          className="w-full bg-transparent text-[16px] tracking-wide placeholder:text-neutral-500 focus:outline-none"
        />
        <button type="submit" aria-label="Search" className="shrink-0 text-indigo-600">
          <Search className="h-6 w-6" strokeWidth={2.5} />
        </button>
      </label>
    </form>
  )

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-100 bg-white/95 backdrop-blur dark:border-neutral-800 dark:bg-[#0b0b0b]/95">
      <div
        className={
          isHome
            ? 'wrap flex h-[76px] items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr] lg:h-[100px] lg:gap-8'
            : 'wrap flex h-[76px] items-center gap-6 lg:h-[100px] lg:gap-8'
        }
      >
        <Link to="/" className="justify-self-start text-[26px] font-bold tracking-tight lg:text-[28px]">
          NoteBox
        </Link>

        {isHome ? (
          <nav aria-label="Landing navigation" className="hidden items-center gap-9 justify-self-center md:flex">
            {LANDING_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`${navLink} ${loc.path === l.to ? 'underline decoration-2 underline-offset-8' : ''}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        ) : (
          <div className="ml-4 hidden max-w-[500px] flex-1 lg:block">{searchBox}</div>
        )}

        <nav className={`ml-auto items-center justify-self-end ${isHome ? 'flex gap-2.5 sm:gap-3' : 'hidden gap-9 lg:flex'}`}>
          {!isHome && (
            <>
              {!user && (
                <Link to="/" className={navLink}>
                  Home
                </Link>
              )}
              <Link to="/shop" className={navLink}>
                Shop
              </Link>

              <div className="group relative">
                <button className={`${navLink} flex items-center gap-1`} aria-haspopup="true">
                  Kits <ChevronDown className="h-4 w-4" />
                </button>
                <div className={dropdown}>
                  <div className={dropdownBox}>
                    {KIT_LINKS.map((l) => (
                      <Link key={l.to} to={l.to} className={dropdownItem}>
                        {l.label}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <Link to="/wishlist" className={navLink}>
                Wishlist
                <Badge n={wishlist.length} />
              </Link>
              <Link to="/cart" className={navLink}>
                Cart
                <Badge n={cartCount} />
              </Link>
            </>
          )}

          {user ? (
            <div className="group relative">
              <button className={`${navLink} flex items-center gap-1`} aria-haspopup="true">
                {user.name.split(' ')[0]} <ChevronDown className="h-4 w-4" />
              </button>
              <div
                className={
                  isHome
                    ? 'invisible absolute right-0 top-full z-40 w-60 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100'
                    : dropdown
                }
              >
                <div className={dropdownBox}>
                  <Link to="/dashboard" className={dropdownItem}>
                    My dashboard
                  </Link>
                  <Link to="/wishlist" className={dropdownItem}>
                    Wishlist & collections
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" className={dropdownItem}>
                      Admin dashboard
                    </Link>
                  )}
                  {user.role === 'delivery' && (
                    <Link to="/delivery" className={dropdownItem}>
                      Delivery dashboard
                    </Link>
                  )}
                  <button
                    onClick={async () => {
                      await logout()
                      navigate('/')
                    }}
                    className={`${dropdownItem} w-full text-left`}
                  >
                    Log out
                  </button>
                </div>
              </div>
            </div>
          ) : isHome ? (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Log in
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          ) : (
            <Link to="/login" className={navLink}>
              Log in
            </Link>
          )}

          {!isHome && (
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="text-amber-400 transition-transform hover:scale-110"
            >
              {dark ? <Sun className="h-6 w-6" fill="currentColor" /> : <Moon className="h-6 w-6" fill="currentColor" />}
            </button>
          )}
        </nav>

        {!isHome && (
          <div className="ml-auto flex items-center gap-4 lg:hidden">
            <Link to="/cart" className="relative text-[15px] font-medium">
              Cart
              <Badge n={cartCount} />
            </Link>
            <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="p-1">
              {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        )}
      </div>

      {isHome && (
        <nav
          aria-label="Landing navigation"
          className="wrap flex items-center justify-center gap-6 border-t border-neutral-100 py-2.5 text-[14px] font-medium md:hidden dark:border-neutral-800"
        >
          {LANDING_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`transition-opacity hover:opacity-70 ${loc.path === l.to ? 'underline decoration-2 underline-offset-4' : ''}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}

      {!isHome && open && (
        <div className="wrap border-t border-neutral-100 pb-6 pt-4 lg:hidden dark:border-neutral-800">
          <div className="mb-4">{searchBox}</div>
          <div className="flex flex-col text-[17px] font-medium">
            {[
              ...(user ? [] : [{ to: '/', label: 'Home' }]),
              { to: '/shop', label: 'Shop' },
              ...KIT_LINKS,
              { to: '/wishlist', label: 'Wishlist' },
              ...(user ? [{ to: '/dashboard', label: 'My dashboard' }] : [{ to: '/login', label: 'Log in' }]),
              ...(user?.role === 'delivery' ? [{ to: '/delivery', label: 'Delivery dashboard' }] : []),
              ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin dashboard' }] : []),
            ].map((l) => (
              <Link key={l.to} to={l.to} className="border-b border-neutral-100 py-3 dark:border-neutral-800">
                {l.label}
              </Link>
            ))}
            <div className="flex items-center justify-between pt-4">
              <button onClick={toggleTheme} className="flex items-center gap-2 text-amber-500">
                {dark ? <Sun className="h-5 w-5" fill="currentColor" /> : <Moon className="h-5 w-5" fill="currentColor" />}
                {dark ? 'Light mode' : 'Dark mode'}
              </button>
              {user && (
                <button
                  onClick={async () => {
                    await logout()
                    navigate('/')
                  }}
                  className="text-neutral-500"
                >
                  Log out
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
