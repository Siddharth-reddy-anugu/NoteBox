'use client'

import { ArrowRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import ProductImage from '../components/ProductImage'
import { Scribble } from '../components/universe/Doodles'
import HeroUniverse from '../components/universe/HeroUniverse'
import { Tilt } from '../components/universe/motion'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Link, useNavigate } from '../lib/router'
import { useHomeMotion } from '../lib/useHomeMotion'
import { money } from '../lib/utils'

export default function Home() {
  const { user, loading } = useAuth()
  const { products, siteContent, adminSettings } = useStore()
  const nav = useNavigate()
  const root = useRef<HTMLDivElement>(null)
  useHomeMotion(root)

  useEffect(() => {
    if (loading || !user) return
    nav(user.role === 'delivery' ? '/delivery' : '/shop', { replace: true })
  }, [loading, user, nav])

  if (!loading && user) {
    return <div className="wrap py-28 text-center text-neutral-500">Redirecting to shop…</div>
  }

  const hero = products.slice(0, 4)

  return (
    <div ref={root} className="nb-universe">
      {/* HERO */}
      <div className="nb-hero relative isolate overflow-hidden">
        <div aria-hidden="true" className="nb-blobs">
          <span />
          <span />
          <span />
        </div>
        <HeroUniverse />
      <section className="wrap grid items-center gap-12 pb-16 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pb-24 lg:pt-16">
        <div data-anchor="copy">
          <span data-hero className="badge-black inline-block">{siteContent.heroBadge}</span>
          <h1 className="mt-6 text-[44px] font-bold leading-[1.05] tracking-tight sm:text-[60px] xl:text-[72px]">
            {siteContent.heroHeadline.split(' ').map((word, i, all) => (
              <span key={i}>
                <span className="nb-word-mask">
                  <span data-word className="relative inline-block">
                    {word}
                    {i === all.length - 1 && <Scribble className="absolute -bottom-1 left-0 h-3 w-full lg:h-4" />}
                  </span>
                </span>{' '}
              </span>
            ))}
          </h1>
          <p data-hero className="mt-6 max-w-xl text-[18px] leading-relaxed text-neutral-600 dark:text-neutral-400">
            {siteContent.heroSubtitle}
          </p>
          <div data-hero data-anchor="cta" className="mt-9 flex flex-wrap gap-4">
            <Link to="/shop" className="btn btn-primary">
              {siteContent.heroPrimaryCta} <ArrowRight className="h-5 w-5" />
            </Link>
            <Link to="/kit-builder" className="btn btn-outline">
              {siteContent.heroSecondaryCta}
            </Link>
          </div>
          <dl data-hero className="mt-12 grid max-w-lg grid-cols-3 gap-6">
            {[
              [`${products.length}+`, 'Everyday essentials'],
              ['4.8★', 'Average rating'],
              [`$${adminSettings.freeShippingOver}`, 'Free shipping over'],
            ].map(([n, l]) => (
              <div key={l}>
                <dt className="text-[28px] font-bold">{n}</dt>
                <dd className="text-[13px] text-neutral-500">{l}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div data-anchor="grid" className="grid grid-cols-2 gap-5">
          {hero.map((p, i) => (
            <div key={p.id} data-hero className={i % 2 === 1 ? 'mt-8' : ''}>
              <Tilt>
                <Link to={`/product/${p.id}`} className="nb-card-glow group relative block aspect-square overflow-hidden rounded-[32px] bg-neutral-200">
                  <ProductImage
                    image={p.image}
                    name={p.name}
                    category={p.category}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-4 left-4 rounded-full bg-white/95 px-4 py-2 text-[13px] font-semibold text-ink shadow">
                    {p.name.length > 22 ? p.name.slice(0, 20) + '…' : p.name} · {money(p.price)}
                  </span>
                </Link>
              </Tilt>
            </div>
          ))}
        </div>
      </section>
      </div>
    </div>
  )
}
