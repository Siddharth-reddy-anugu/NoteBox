'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import ProductCard from '../components/ProductCard'
import Sidebar, { ALL } from '../components/Sidebar'
import { useStore } from '../context/StoreContext'
import { useLocation, useNavigate, withQuery } from '../lib/router'
import { discountPercentOf, ratingOf } from '../lib/utils'

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'newest', label: 'Newest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Top rated' },
  { id: 'name', label: 'Name A to Z' },
]

const PAGE = 12

export default function Shop() {
  const { products, reviews } = useStore()
  const { params } = useLocation()
  const nav = useNavigate()
  const [shown, setShown] = useState(PAGE)

  const cat = params.get('cat') ?? ALL
  const q = params.get('q') ?? ''
  const sort = params.get('sort') ?? 'featured'
  const min = params.get('min') ?? ''
  const max = params.get('max') ?? ''
  const minRating = Number(params.get('rating') ?? 0)
  const onSale = params.get('sale') === '1'
  const inStock = params.get('stock') === '1'
  const onlyNew = params.get('new') === '1'

  const current: Record<string, string | undefined> = {
    q,
    cat: cat === ALL ? undefined : cat,
    sort: sort === 'featured' ? undefined : sort,
    min,
    max,
    rating: minRating ? String(minRating) : undefined,
    sale: onSale ? '1' : undefined,
    stock: inStock ? '1' : undefined,
    new: onlyNew ? '1' : undefined,
  }

  const update = (patch: Record<string, string | undefined>) => {
    nav(withQuery('/shop', { ...current, ...patch }), { replace: true })
    setShown(PAGE)
  }

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    const lo = min === '' ? 0 : Number(min)
    const hi = max === '' ? Infinity : Number(max)
    const list = products.filter((p) => {
      if (cat !== ALL && p.category !== cat) return false
      if (term) {
        const hay = `${p.name} ${p.category} ${p.description} ${p.tags.join(' ')}`.toLowerCase()
        if (!term.split(/\s+/).every((w) => hay.includes(w))) return false
      }
      if (p.price < lo || p.price > hi) return false
      if (minRating && ratingOf(p, reviews).rating < minRating) return false
      if (onSale && discountPercentOf(p) === 0) return false
      if (inStock && p.stock <= 0) return false
      if (onlyNew && !p.isNew) return false
      return true
    })

    const sorted = [...list]
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price)
        break
      case 'rating':
        sorted.sort((a, b) => ratingOf(b, reviews).rating - ratingOf(a, reviews).rating)
        break
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'newest':
        sorted.sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew))
        break
      default:
        sorted.sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || b.rating - a.rating)
    }
    return sorted
  }, [products, reviews, cat, q, sort, min, max, minRating, onSale, inStock, onlyNew])

  const activeFilters = [min, max, minRating, onSale, inStock, onlyNew].filter(Boolean).length

  const filters = (
    <div className="flex flex-col gap-7">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-bold uppercase tracking-[0.12em]">Filters</h3>
        {(activeFilters > 0 || q || cat !== ALL) && (
          <button onClick={() => nav('/shop', { replace: true })} className="text-[13px] text-neutral-500 underline">
            Clear all
          </button>
        )}
      </div>

      <div>
        <p className="label !pl-0">Price range</p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Min"
            value={min}
            onChange={(e) => update({ min: e.target.value })}
            className="input !px-4 !py-2.5"
          />
          <span className="text-neutral-400">–</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Max"
            value={max}
            onChange={(e) => update({ max: e.target.value })}
            className="input !px-4 !py-2.5"
          />
        </div>
      </div>

      <div>
        <p className="label !pl-0">Minimum rating</p>
        <div className="flex flex-wrap gap-2">
          {[
            { v: 0, l: 'Any' },
            { v: 4, l: '4★ & up' },
            { v: 4.5, l: '4.5★ & up' },
          ].map((r) => (
            <button
              key={r.v}
              onClick={() => update({ rating: r.v ? String(r.v) : undefined })}
              className={`chip !px-3.5 !py-1.5 !text-[13px] ${minRating === r.v ? 'chip-active' : ''}`}
            >
              {r.l}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {[
          { key: 'sale', label: 'On sale', value: onSale },
          { key: 'stock', label: 'In stock only', value: inStock },
          { key: 'new', label: 'New arrivals', value: onlyNew },
        ].map((f) => (
          <label key={f.key} className="flex cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              checked={f.value}
              onChange={(e) => update({ [f.key]: e.target.checked ? '1' : undefined })}
              className="h-5 w-5 accent-ink"
            />
            {f.label}
          </label>
        ))}
      </div>
    </div>
  )

  return (
    <div className="wrap flex gap-[40px] pb-10 xl:gap-[60px]">
      <Sidebar active={cat} onChange={(c) => update({ cat: c === ALL ? undefined : c })} extra={filters} />

      <main className="min-w-0 flex-1 pt-6 lg:pt-[50px]">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight sm:text-[32px]">{cat === ALL ? 'All products' : cat}</h1>
            <p className="text-neutral-500">
              {results.length} {results.length === 1 ? 'item' : 'items'}
              {q && (
                <>
                  {' '}
                  for “{q}”
                </>
              )}
            </p>
          </div>
          <label className="flex items-center gap-3 text-[14px] text-neutral-500">
            Sort by
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === 'featured' ? undefined : e.target.value })}
              className="input !w-auto !py-2.5 pr-8"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <details className="mb-8 rounded-3xl border border-neutral-200 p-5 lg:hidden dark:border-neutral-800">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold">
            <SlidersHorizontal className="h-5 w-5" /> Filters {activeFilters > 0 && `(${activeFilters})`}
          </summary>
          <div className="mt-5">{filters}</div>
        </details>

        {results.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-[22px] font-semibold">No products match your search</p>
            <p className="mt-2 text-neutral-500">Try fewer filters or a different keyword.</p>
            <button onClick={() => nav('/shop', { replace: true })} className="btn btn-primary mt-6">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-x-[25px] gap-y-[45px] sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">
              {results.slice(0, shown).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {shown < results.length && (
              <div className="mt-14 text-center">
                <button onClick={() => setShown((s) => s + PAGE)} className="btn btn-outline">
                  Show more ({results.length - shown} left)
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
