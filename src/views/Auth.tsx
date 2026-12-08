'use client'

import { Eye, EyeOff, Gift, Sparkles, Wrench } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import ProductImage from '../components/ProductImage'
import { Scribble } from '../components/universe/Doodles'
import { Tilt } from '../components/universe/motion'
import { DEMO_ADMIN, useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { DEMO_DELIVERY_PARTNER } from '../data/adminDefaults'
import { Link, useLocation, useNavigate } from '../lib/router'
import { useHomeMotion } from '../lib/useHomeMotion'
import { money } from '../lib/utils'

const HIGHLIGHT_CHIPS = [
  { icon: Wrench, label: 'Custom Kits', tone: 'nb-tone-0' },
  { icon: Sparkles, label: 'Smart Study Kit', tone: 'nb-tone-1' },
  { icon: Gift, label: 'Mystery Box', tone: 'nb-tone-3' },
]

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  )
}

export default function Auth({ mode }: { mode: 'login' | 'signup' }) {
  const { user, login, loginWithGoogle, signup, loading, mode: backend } = useAuth()
  const { products } = useStore()
  const { params } = useLocation()
  const nav = useNavigate()
  const next = params.get('next') || '/shop'
  const root = useRef<HTMLDivElement>(null)
  useHomeMotion(root)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'
  const nextQuery = params.get('next') ? `?next=${encodeURIComponent(next)}` : ''
  const showcase = products.slice(0, 2)

  useEffect(() => {
    if (!user) return
    if (user.role === 'delivery') nav('/delivery', { replace: true })
    else nav(next, { replace: true })
  }, [user, next, nav])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    if (isSignup && name.trim().length < 2) return setError('Please enter your name.')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email address.')
    if (password.length < 6) return setError('Password must be at least 6 characters.')

    setBusy(true)
    const result = isSignup ? await signup(name, email, password) : await login(email, password)
    setBusy(false)
    if (result.error) setError(result.error)
    else if (result.info) setInfo(result.info)
  }

  const handleGoogle = async () => {
    setError('')
    setInfo('')
    setBusy(true)
    const result = await loginWithGoogle()
    setBusy(false)
    if (result.error) setError(result.error)
  }

  return (
    <div
      ref={root}
      className="nb-universe relative isolate flex min-h-[calc(100vh-120px)] items-center overflow-hidden bg-[radial-gradient(circle_at_12%_18%,rgba(255,211,107,0.42),transparent_42%),radial-gradient(circle_at_88%_16%,rgba(185,162,255,0.44),transparent_42%),radial-gradient(circle_at_55%_90%,rgba(127,224,189,0.38),transparent_45%)] py-10 lg:py-16 dark:bg-none"
    >
      {/* Landing-page pastel aura blobs */}
      <div aria-hidden="true" className="nb-blobs">
        <span />
        <span />
        <span />
      </div>

      <div className="wrap relative z-10 flex justify-center">
        {/* Single unified colourful container with pastel gradient ring */}
        <div className="w-full max-w-[1080px] rounded-[42px] bg-gradient-to-br from-[#ffd36b] via-[#b9a2ff] to-[#7fe0bd] p-[1.5px] shadow-[0_28px_80px_-24px_rgba(104,78,196,0.35)]">
          <div className="overflow-hidden rounded-[40px] bg-white/95 backdrop-blur-xl md:grid md:grid-cols-[1.08fr_1fr] dark:bg-neutral-900/95">
            {/* Left column: vibrant landing-page palette, real product cards & stats */}
            <div className="relative hidden flex-col justify-between border-r border-neutral-200/70 bg-gradient-to-br from-[#fff1c9] via-[#f2ebff] to-[#dcf8ee] p-10 lg:p-12 md:flex dark:border-neutral-800 dark:from-neutral-900 dark:via-[#1a1626] dark:to-[#11211b]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="badge-black inline-block">
                    {isSignup ? 'Join NoteBox' : 'New season drop'}
                  </span>
                  <span className="rounded-full bg-[#ffd36b] px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-sm">
                    4.8★ Top rated
                  </span>
                </div>

                <h2 className="mt-6 text-[36px] font-bold leading-[1.06] tracking-tight xl:text-[44px]">
                  {isSignup ? 'Stationery, built for how you ' : 'Stationery, built around the way you '}
                  <span className="relative inline-block">
                    {isSignup ? 'create.' : 'work.'}
                    <Scribble className="absolute -bottom-1 left-0 h-3 w-full" />
                  </span>
                </h2>

                <p className="mt-4 max-w-md text-[16px] leading-relaxed text-neutral-700 dark:text-neutral-300">
                  Beautiful notebooks, pens and desk tools. Sign in to save custom kits, track orders and explore the full shop.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {HIGHLIGHT_CHIPS.map(({ icon: Icon, label, tone }) => (
                    <span
                      key={label}
                      className={`chip nb-chip ${tone} !cursor-default !border-white/80 bg-white/75 text-[13px] font-medium shadow-sm dark:!border-neutral-700 dark:bg-neutral-800/75`}
                    >
                      <Icon className="nb-chip-icon h-4 w-4" />
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Staggered product photography cards matching the landing page hero */}
              <div className="my-7 grid grid-cols-2 gap-5">
                {showcase.map((p, i) => (
                  <div key={p.id} className={i === 1 ? 'mt-5' : ''}>
                    <Tilt max={6}>
                      <div className="nb-card-glow group relative aspect-square overflow-hidden rounded-[28px] bg-neutral-200 ring-4 ring-white/75 dark:ring-neutral-800/80">
                        <ProductImage
                          image={p.image}
                          name={p.name}
                          category={p.category}
                          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                        />
                        <span className="absolute bottom-3 left-3 right-3 truncate rounded-full bg-white/95 px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow">
                          {p.name.length > 18 ? p.name.slice(0, 17) + '…' : p.name} · {money(p.price)}
                        </span>
                      </div>
                    </Tilt>
                  </div>
                ))}
              </div>

              <dl className="grid grid-cols-3 gap-5 border-t border-black/10 pt-5 dark:border-white/10">
                {[
                  ['30+', 'Everyday essentials'],
                  ['4.8★', 'Average rating'],
                  ['$50', 'Free shipping over'],
                ].map(([n, l]) => (
                  <div key={l}>
                    <dt className="text-[24px] font-bold">{n}</dt>
                    <dd className="text-[12px] text-neutral-600 dark:text-neutral-400">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Right column: colourful-accented auth form */}
            <div className="bg-[radial-gradient(circle_at_100%_0%,rgba(185,162,255,0.16),transparent_52%),radial-gradient(circle_at_0%_100%,rgba(255,211,107,0.16),transparent_48%)] p-8 sm:p-10 lg:p-12 dark:bg-none">
              <div className="inline-flex rounded-full bg-gradient-to-r from-[#fff1cc] via-[#f1ebff] to-[#e0f8ef] p-1.5 dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800">
                <Link
                  to={`/login${nextQuery}`}
                  className={`rounded-full px-5 py-2 text-[14px] font-semibold transition ${
                    !isSignup ? 'bg-ink text-white shadow-sm dark:bg-white dark:text-ink' : 'text-neutral-600 hover:text-ink dark:text-neutral-300'
                  }`}
                >
                  Log in
                </Link>
                <Link
                  to={`/signup${nextQuery}`}
                  className={`rounded-full px-5 py-2 text-[14px] font-semibold transition ${
                    isSignup ? 'bg-ink text-white shadow-sm dark:bg-white dark:text-ink' : 'text-neutral-600 hover:text-ink dark:text-neutral-300'
                  }`}
                >
                  Sign up
                </Link>
              </div>

              <h1 className="mt-6 text-[32px] font-bold tracking-tight">
                {isSignup ? 'Create your account' : 'Welcome back'}
              </h1>
              <p className="mt-1.5 text-[15px] text-neutral-600 dark:text-neutral-400">
                {isSignup ? 'Create an account to start shopping.' : 'Log in to head straight to the NoteBox shop.'}
              </p>

              <button
                type="button"
                disabled={busy || loading}
                onClick={handleGoogle}
                className="btn mt-6 w-full border border-neutral-300 bg-white text-ink shadow-sm transition hover:border-[#a78bfa] hover:bg-[#faf8ff] dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="my-6 flex items-center gap-3 text-[12px] font-medium uppercase tracking-[0.12em] text-neutral-400">
                <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
                or
                <span className="h-px flex-1 bg-neutral-200 dark:bg-neutral-800" />
              </div>

              <form onSubmit={submit} noValidate>
                <div className="flex flex-col gap-4">
                  {isSignup && (
                    <div>
                      <label className="label" htmlFor="name">
                        Full name
                      </label>
                      <input
                        id="name"
                        className="input focus:border-[#8b5cf6] focus:ring-4 focus:ring-[#b9a2ff]/25"
                        autoComplete="name"
                        placeholder="Alex Morgan"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                  )}
                  <div>
                    <label className="label" htmlFor="email">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      className="input focus:border-[#8b5cf6] focus:ring-4 focus:ring-[#b9a2ff]/25"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="password">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={show ? 'text' : 'password'}
                        className="input pr-14 focus:border-[#8b5cf6] focus:ring-4 focus:ring-[#b9a2ff]/25"
                        autoComplete={isSignup ? 'new-password' : 'current-password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        aria-label={show ? 'Hide password' : 'Show password'}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-ink dark:hover:text-white"
                      >
                        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-[14px] text-red-700">{error}</p>}
                {info && <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-[14px] text-emerald-800">{info}</p>}

                <button
                  type="submit"
                  disabled={busy || loading}
                  className="btn mt-6 w-full bg-gradient-to-r from-[#1b1b22] via-[#342663] to-[#1b1b22] text-white shadow-lg shadow-[#a78bfa]/25 hover:brightness-110 dark:from-white dark:via-violet-100 dark:to-white dark:text-ink"
                >
                  {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
                </button>

                {backend === 'local' && !isSignup && (
                  <div className="mt-5 flex flex-col gap-2 rounded-2xl bg-gradient-to-r from-[#fff3d1] via-[#f5efff] to-[#e4f9f1] px-4 py-3 text-[13px] text-neutral-700 dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800 dark:text-neutral-300">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink dark:text-white">Demo admin</p>
                        <p className="truncate text-[12px] opacity-80">
                          {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(DEMO_ADMIN.email)
                          setPassword(DEMO_ADMIN.password)
                        }}
                        className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-sm transition hover:scale-105 dark:bg-neutral-900 dark:text-white"
                      >
                        Fill
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-black/10 pt-2 dark:border-white/10">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink dark:text-white">Demo delivery partner</p>
                        <p className="truncate text-[12px] opacity-80">
                          {DEMO_DELIVERY_PARTNER.email} · {DEMO_DELIVERY_PARTNER.password}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEmail(DEMO_DELIVERY_PARTNER.email)
                          setPassword(DEMO_DELIVERY_PARTNER.password)
                        }}
                        className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-sm transition hover:scale-105 dark:bg-neutral-900 dark:text-white"
                      >
                        Fill
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
