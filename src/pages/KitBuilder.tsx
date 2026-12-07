'use client'

import { Check, Shuffle, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import ProductImage from '../components/ProductImage'
import { useStore } from '../context/StoreContext'
import { KIT_COLOR_OPTIONS } from '../data/adminDefaults'
import { CATEGORIES } from '../data/products'
import { navigate } from '../lib/router'
import { money, round2, shuffle } from '../lib/utils'

export default function KitBuilder() {
  const { products, addLine, kitConfig, toast } = useStore()
  const SIZES = kitConfig.boxes.filter((b) => b.enabled)
  const COLORS = KIT_COLOR_OPTIONS.filter((c) => kitConfig.enabledColors.includes(c.id))
  const LABEL_PRICE = kitConfig.labelPrice
  const FULL_BOX_DISCOUNT = kitConfig.fullBoxDiscount

  const [sizeId, setSizeId] = useState(SIZES[1]?.id ?? SIZES[0]?.id ?? 'classic')
  const [colorId, setColorId] = useState(COLORS[0]?.id ?? 'ink')
  const [picked, setPicked] = useState<string[]>([])
  const [labelOn, setLabelOn] = useState(false)
  const [labelText, setLabelText] = useState('')
  const [cat, setCat] = useState('All')

  const size = SIZES.find((s) => s.id === sizeId) ?? SIZES[0]
  const color = COLORS.find((c) => c.id === colorId) ?? COLORS[0] ?? KIT_COLOR_OPTIONS[0]

  const eligible = useMemo(() => products.filter((p) => p.stock > 0 && p.category !== 'Gift Sets' && p.price <= 45), [products])
  const shown = cat === 'All' ? eligible : eligible.filter((p) => p.category === cat)
  const pickedProducts = picked.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined)

  const itemsTotal = round2(pickedProducts.reduce((s, p) => s + p.price, 0))
  const label = labelOn ? LABEL_PRICE : 0
  const subtotal = round2(itemsTotal + size.price + label)
  const full = picked.length === size.slots
  const discount = full ? round2((subtotal * FULL_BOX_DISCOUNT) / 100) : 0
  const total = round2(subtotal - discount)

  const changeSize = (id: string) => {
    const next = SIZES.find((s) => s.id === id)
    if (!next) return
    setSizeId(id)
    setPicked((p) => p.slice(0, next.slots))
  }

  const toggle = (id: string) => {
    if (picked.includes(id)) return setPicked(picked.filter((x) => x !== id))
    if (picked.length >= size.slots) return toast(`Your ${size.name.toLowerCase()} is full. Remove an item first.`, 'error')
    setPicked([...picked, id])
  }

  const surprise = () => {
    const remaining = shuffle(eligible.filter((p) => !picked.includes(p.id))).slice(0, size.slots - picked.length)
    setPicked([...picked, ...remaining.map((p) => p.id)])
  }

  const addToCart = () => {
    if (picked.length === 0) return toast('Add at least one item to your kit.', 'error')
    const details = [`${size.name} in ${color.name}`, `${picked.length} of ${size.slots} slots filled`]
    if (labelOn && labelText.trim()) details.push(`Label: “${labelText.trim()}”`)
    if (discount > 0) details.push(`Full box discount applied (${FULL_BOX_DISCOUNT}%)`)
    addLine({
      kind: 'kit',
      name: `Custom Kit · ${size.name}`,
      price: total,
      qty: 1,
      image: pickedProducts[0]?.image,
      details,
      contents: picked,
    })
    navigate('/cart')
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow mb-3">Custom Kit Builder</p>
      <h1 className="section-title max-w-3xl">Design a box of stationery that is entirely yours</h1>
      <p className="mt-4 max-w-2xl text-[17px] text-neutral-600 dark:text-neutral-400">
        Choose a box, fill every slot and add a personal label. Fill the whole box to save {FULL_BOX_DISCOUNT}%.
      </p>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_440px]">
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="mb-5 text-[22px] font-bold">1. Choose your box</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => changeSize(s.id)}
                  className={`rounded-[28px] border p-6 text-left transition ${
                    sizeId === s.id ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-ink' : 'border-neutral-300 hover:border-ink dark:border-neutral-700'
                  }`}
                >
                  <p className="text-[20px] font-bold">{s.name}</p>
                  <p className="mt-1 text-[14px] opacity-70">{s.slots} slots</p>
                  <p className="mt-4 text-[18px] font-semibold">{money(s.price)}</p>
                </button>
              ))}
            </div>

            <p className="label mt-7 !pl-0">Box colour: {color.name}</p>
            <div className="flex gap-3">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setColorId(c.id)}
                  aria-label={c.name}
                  style={{ background: c.hex }}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                    colorId === c.id ? 'border-olive-deep ring-2 ring-offset-2 ring-olive-deep' : 'border-neutral-300'
                  }`}
                >
                  {colorId === c.id && <Check className={`h-5 w-5 ${c.id === 'ink' ? 'text-white' : 'text-ink'}`} />}
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[22px] font-bold">2. Fill your box</h2>
              <button onClick={surprise} disabled={full} className="chip">
                <Shuffle className="h-4 w-4" /> Fill the rest for me
              </button>
            </div>

            <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
              {['All', ...CATEGORIES.filter((c) => c !== 'Gift Sets')].map((c) => (
                <button key={c} onClick={() => setCat(c)} className={`chip shrink-0 ${cat === c ? 'chip-active' : ''}`}>
                  {c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-4">
              {shown.map((p) => {
                const on = picked.includes(p.id)
                return (
                  <button key={p.id} onClick={() => toggle(p.id)} className="group text-left">
                    <div
                      className={`relative aspect-square overflow-hidden rounded-3xl border-2 transition ${
                        on ? 'border-ink dark:border-white' : 'border-transparent'
                      }`}
                    >
                      <ProductImage image={p.image} name={p.name} category={p.category} className="h-full w-full" label={false} />
                      {on && (
                        <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white dark:bg-white dark:text-ink">
                          <Check className="h-5 w-5" />
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 line-clamp-1 text-[14px] font-medium">{p.name}</p>
                    <p className="text-[14px] text-neutral-500">{money(p.price)}</p>
                  </button>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-5 text-[22px] font-bold">3. Make it personal</h2>
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={labelOn} onChange={(e) => setLabelOn(e.target.checked)} className="h-5 w-5 accent-ink" />
              Add a printed name label (+{money(LABEL_PRICE)})
            </label>
            {labelOn && (
              <input
                className="input mt-4 max-w-md"
                maxLength={24}
                placeholder="e.g. Aanya's Study Kit"
                value={labelText}
                onChange={(e) => setLabelText(e.target.value)}
              />
            )}
          </section>
        </div>

        {/* PREVIEW */}
        <aside className="h-fit lg:sticky lg:top-[120px]">
          <div className="panel">
            <h2 className="mb-5 text-[22px] font-bold">Your kit</h2>

            <div className="rounded-[28px] p-4 transition-colors" style={{ background: color.hex }}>
              <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${size.cols}, minmax(0, 1fr))` }}>
                {Array.from({ length: size.slots }, (_, i) => {
                  const p = pickedProducts[i]
                  return p ? (
                    <div key={p.id} className="group relative aspect-square overflow-hidden rounded-2xl bg-white">
                      <ProductImage image={p.image} name={p.name} category={p.category} className="h-full w-full" label={false} />
                      <button
                        onClick={() => toggle(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div
                      key={`empty-${i}`}
                      className={`flex aspect-square items-center justify-center rounded-2xl border-2 border-dashed text-[14px] font-semibold ${
                        color.id === 'ink' ? 'border-white/30 text-white/50' : 'border-ink/25 text-ink/50'
                      }`}
                    >
                      {i + 1}
                    </div>
                  )
                })}
              </div>
              {labelOn && labelText.trim() && (
                <p className={`mt-3 text-center text-[13px] font-semibold tracking-wide ${color.id === 'ink' ? 'text-white' : 'text-ink'}`}>
                  {labelText.trim()}
                </p>
              )}
            </div>

            <p className="mt-4 text-center text-[14px] text-neutral-500">
              {picked.length} of {size.slots} slots filled
            </p>

            <dl className="mt-5 flex flex-col gap-2.5 border-t border-neutral-200 pt-5 text-[15px] dark:border-neutral-700">
              <div className="flex justify-between">
                <dt className="text-neutral-500">Items</dt>
                <dd>{money(itemsTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-neutral-500">{size.name}</dt>
                <dd>{money(size.price)}</dd>
              </div>
              {labelOn && (
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Name label</dt>
                  <dd>{money(LABEL_PRICE)}</dd>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <dt>Full box ({FULL_BOX_DISCOUNT}% off)</dt>
                  <dd>-{money(discount)}</dd>
                </div>
              )}
              <div className="mt-1 flex justify-between text-[22px] font-bold">
                <dt>Total</dt>
                <dd>{money(total)}</dd>
              </div>
            </dl>

            <button onClick={addToCart} disabled={picked.length === 0} className="btn btn-primary mt-6 w-full">
              Add kit to cart
            </button>
            {!full && picked.length > 0 && (
              <p className="mt-3 text-center text-[13px] text-neutral-500">
                Add {size.slots - picked.length} more to save {FULL_BOX_DISCOUNT}%.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
