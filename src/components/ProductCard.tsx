'use client'

import { Heart } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { Link } from '../lib/router'
import { discountPercentOf, money, ratingOf } from '../lib/utils'
import type { Product } from '../types'
import ProductImage from './ProductImage'
import Stars from './Stars'

export default function ProductCard({ product: p }: { product: Product }) {
  const { wishlist, toggleWish, addToCart, reviews } = useStore()
  const wished = wishlist.includes(p.id)
  const off = discountPercentOf(p)
  const { rating, count } = ratingOf(p, reviews)
  const soldOut = p.stock <= 0

  return (
    <article className="group">
      <div className="relative aspect-square overflow-hidden rounded-[32px] bg-neutral-200 transition-shadow duration-300 group-hover:shadow-[0_22px_44px_-26px_rgba(74,55,140,0.38)] dark:bg-neutral-800">
        <Link to={`/product/${p.id}`} aria-label={p.name}>
          <ProductImage
            image={p.image}
            name={p.name}
            category={p.category}
            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="pointer-events-none absolute left-5 top-5 flex flex-col items-start gap-2.5">
          {p.isNew && <span className="badge-black">New</span>}
          {off > 0 && <span className="badge-olive">-{off}%</span>}
          {p.featured && <span className="badge-black">Featured</span>}
          {soldOut && <span className="rounded-full bg-neutral-500 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-white">Sold out</span>}
        </div>

        <button
          onClick={() => toggleWish(p.id)}
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow transition-opacity lg:opacity-0 lg:group-hover:opacity-100"
        >
          <Heart className={`h-5 w-5 ${wished ? 'fill-red-500 text-red-500' : ''}`} />
        </button>

        <button
          onClick={() => addToCart(p)}
          disabled={soldOut}
          className="absolute bottom-5 left-5 right-5 rounded-full bg-ink py-3 text-[15px] font-medium text-white transition-opacity disabled:hidden lg:opacity-0 lg:group-hover:opacity-100"
        >
          Add to cart
        </button>
      </div>

      <div className="px-1 pt-5">
        <p className="text-[13px] uppercase tracking-[0.14em] text-neutral-600 dark:text-neutral-400">{p.category}</p>
        <h3 className="mt-2.5 text-[19px] font-semibold leading-snug">
          <Link to={`/product/${p.id}`} className="hover:underline">
            {p.name}
          </Link>
        </h3>
        <div className="mt-2.5 flex items-center gap-3">
          <Stars rating={rating} />
          <span className="text-[15px] text-neutral-600 dark:text-neutral-400">({count})</span>
        </div>
        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-[24px] font-bold">{money(p.price)}</span>
          {p.oldPrice && <span className="text-[15px] text-neutral-500 line-through">{money(p.oldPrice)}</span>}
        </div>
      </div>
    </article>
  )
}
