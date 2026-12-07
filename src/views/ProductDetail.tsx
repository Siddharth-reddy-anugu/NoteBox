'use client'

import { Check, FolderPlus, Heart, Minus, Plus, RotateCcw, Truck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import ProductCard from '../components/ProductCard'
import ProductImage from '../components/ProductImage'
import SaveToCollection from '../components/SaveToCollection'
import Stars from '../components/Stars'
import { useAuth } from '../context/AuthContext'
import { useStore } from '../context/StoreContext'
import { Link, navigate, withQuery } from '../lib/router'
import { discountPercentOf, formatDate, money, ratingOf } from '../lib/utils'

export default function ProductDetail({ id }: { id: string }) {
  const { user } = useAuth()
  const { products, reviews, addReview, addToCart, wishlist, toggleWish } = useStore()
  const product = products.find((p) => p.id === id)

  const [qty, setQty] = useState(1)
  const [variant, setVariant] = useState<string | undefined>(undefined)
  const [saveOpen, setSaveOpen] = useState(false)
  const [stars, setStars] = useState(5)
  const [text, setText] = useState('')

  if (!product) {
    return (
      <div className="wrap py-32 text-center">
        <p className="text-[28px] font-bold">Product not found</p>
        <p className="mt-2 text-neutral-500">It may have been removed from the catalogue.</p>
        <Link to="/shop" className="btn btn-primary mt-8">
          Back to shop
        </Link>
      </div>
    )
  }

  const chosen = variant ?? product.colors?.[0]
  const { rating, count } = ratingOf(product, reviews)
  const off = discountPercentOf(product)
  const wished = wishlist.includes(product.id)
  const soldOut = product.stock <= 0
  const productReviews = reviews.filter((r) => r.productId === product.id && !r.hidden)
  const related = products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)

  const submitReview = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim().length < 5) return
    addReview(product.id, stars, text)
    setText('')
    setStars(5)
  }

  return (
    <div className="wrap pb-10 pt-8">
      <nav className="mb-8 text-[14px] text-neutral-500">
        <Link to="/shop" className="hover:underline">
          Shop
        </Link>
        {' / '}
        <Link to={withQuery('/shop', { cat: product.category })} className="hover:underline">
          {product.category}
        </Link>
        {' / '}
        <span className="text-ink dark:text-white">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-square overflow-hidden rounded-[40px] bg-neutral-200 dark:bg-neutral-800">
          <ProductImage image={product.image} name={product.name} category={product.category} className="h-full w-full" />
          <div className="absolute left-6 top-6 flex flex-col items-start gap-2.5">
            {product.isNew && <span className="badge-black">New</span>}
            {off > 0 && <span className="badge-olive">-{off}%</span>}
            {product.featured && <span className="badge-black">Featured</span>}
          </div>
        </div>

        <div>
          <p className="eyebrow">{product.category}</p>
          <h1 className="mt-3 text-[34px] font-bold leading-tight sm:text-[42px]">{product.name}</h1>
          <div className="mt-4 flex items-center gap-3">
            <Stars rating={rating} />
            <span className="text-neutral-500">
              {rating.toFixed(1)} ({count} reviews)
            </span>
          </div>

          <div className="mt-6 flex items-baseline gap-4">
            <span className="text-[38px] font-bold">{money(product.price)}</span>
            {product.oldPrice && <span className="text-[20px] text-neutral-500 line-through">{money(product.oldPrice)}</span>}
          </div>

          <p className="mt-6 text-[17px] leading-relaxed text-neutral-700 dark:text-neutral-300">{product.description}</p>

          {product.colors && product.colors.length > 0 && (
            <div className="mt-7">
              <p className="label !pl-0">Colour: {chosen}</p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button key={c} onClick={() => setVariant(c)} className={`chip ${chosen === c ? 'chip-active' : ''}`}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className={`mt-7 text-[14px] font-medium ${soldOut ? 'text-red-600' : product.stock < 10 ? 'text-amber-600' : 'text-green-700'}`}>
            {soldOut ? 'Out of stock' : product.stock < 10 ? `Only ${product.stock} left` : 'In stock, ships in 2 days'}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-neutral-300 dark:border-neutral-700">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease" className="p-4">
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))} aria-label="Increase" className="p-4">
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button onClick={() => addToCart(product, qty, chosen)} disabled={soldOut} className="btn btn-primary flex-1 sm:flex-none sm:px-12">
              Add to cart
            </button>
            <button
              onClick={() => {
                addToCart(product, qty, chosen)
                navigate('/cart')
              }}
              disabled={soldOut}
              className="btn btn-outline"
            >
              Buy now
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button onClick={() => toggleWish(product.id)} className="chip">
              <Heart className={`h-4 w-4 ${wished ? 'fill-red-500 text-red-500' : ''}`} />
              {wished ? 'In wishlist' : 'Add to wishlist'}
            </button>
            <button
              onClick={() => (user ? setSaveOpen(true) : toggleWish(product.id))}
              className="chip"
            >
              <FolderPlus className="h-4 w-4" /> Save to collection
            </button>
          </div>

          <ul className="mt-9 grid gap-3 border-t border-neutral-200 pt-8 sm:grid-cols-2 dark:border-neutral-800">
            {product.features.map((f) => (
              <li key={f} className="flex items-start gap-3 text-[15px]">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-olive-deep" />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-8 grid gap-4 rounded-3xl bg-cream p-6 sm:grid-cols-2 dark:bg-neutral-900">
            <p className="flex items-center gap-3 text-[14px]">
              <Truck className="h-5 w-5" /> Free shipping over $50
            </p>
            <p className="flex items-center gap-3 text-[14px]">
              <RotateCcw className="h-5 w-5" /> 30 day returns
            </p>
          </div>
        </div>
      </div>

      {/* REVIEWS */}
      <section className="mt-20 grid gap-12 lg:grid-cols-[1fr_420px]">
        <div>
          <h2 className="section-title mb-8">Customer reviews</h2>
          {productReviews.length === 0 ? (
            <p className="text-neutral-500">No written reviews yet. Be the first to share your thoughts.</p>
          ) : (
            <ul className="flex flex-col gap-5">
              {productReviews.map((r) => (
                <li key={r.id} className="panel !p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-[13px] text-neutral-500">{formatDate(r.createdAt)}</p>
                  </div>
                  <Stars rating={r.rating} className="!text-[14px]" />
                  <p className="mt-3 text-neutral-700 dark:text-neutral-300">{r.text}</p>
                  {r.adminReply && (
                    <div className="mt-3 rounded-2xl bg-cream px-4 py-3 text-[13px] dark:bg-neutral-800">
                      <p className="font-semibold text-ink dark:text-white">NoteBox team reply</p>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-300">{r.adminReply}</p>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <form onSubmit={submitReview} className="panel h-fit">
          <h3 className="mb-5 text-[20px] font-bold">Write a review</h3>
          <label className="label" htmlFor="stars">
            Rating
          </label>
          <select id="stars" value={stars} onChange={(e) => setStars(Number(e.target.value))} className="input mb-4">
            {[5, 4, 3, 2, 1].map((s) => (
              <option key={s} value={s}>
                {'★'.repeat(s)}
                {'☆'.repeat(5 - s)}
              </option>
            ))}
          </select>
          <label className="label" htmlFor="review-text">
            Your review
          </label>
          <textarea
            id="review-text"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What did you like or dislike?"
            className="input-area mb-4"
          />
          <button type="submit" className="btn btn-primary w-full" disabled={text.trim().length < 5}>
            {user ? 'Submit review' : 'Log in to review'}
          </button>
        </form>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="section-title mb-8">You might also like</h2>
          <div className="grid grid-cols-1 gap-x-[25px] gap-y-[45px] sm:grid-cols-2 xl:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SaveToCollection productId={product.id} open={saveOpen} onClose={() => setSaveOpen(false)} />
    </div>
  )
}
