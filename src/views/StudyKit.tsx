'use client'

import { RefreshCw, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import ProductImage from '../components/ProductImage'
import { useStore } from '../context/StoreContext'
import { BUNDLE_DISCOUNT, LEVELS, STYLES, SUBJECTS, generateStudyKit, type KitItem } from '../lib/studyKit'
import { Link, navigate } from '../lib/router'
import { money, round2 } from '../lib/utils'

export default function StudyKit() {
  const { products, addLine, toast } = useStore()
  const [level, setLevel] = useState('college')
  const [subjects, setSubjects] = useState<string[]>(['math'])
  const [style, setStyle] = useState('visual')
  const [budget, setBudget] = useState(60)
  const [seed, setSeed] = useState(1)
  const [kit, setKit] = useState<KitItem[] | null>(null)

  const toggleSubject = (id: string) =>
    setSubjects((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const generate = (nextSeed: number) => {
    if (subjects.length === 0) return toast('Pick at least one subject.', 'error')
    setSeed(nextSeed)
    setKit(generateStudyKit(products, { level, subjects, style, budget, seed: nextSeed }))
  }

  const subtotal = round2((kit ?? []).reduce((s, i) => s + i.product.price, 0))
  const discount = round2((subtotal * BUNDLE_DISCOUNT) / 100)
  const total = round2(subtotal - discount)

  const addToCart = () => {
    if (!kit || kit.length === 0) return
    addLine({
      kind: 'study',
      name: 'Smart Study Kit',
      price: total,
      qty: 1,
      image: kit[0].product.image,
      details: [
        `${LEVELS.find((l) => l.id === level)?.label} · ${subjects.map((s) => SUBJECTS.find((x) => x.id === s)?.label).join(', ')}`,
        `${BUNDLE_DISCOUNT}% study bundle discount applied`,
      ],
      contents: kit.map((i) => i.product.id),
    })
    navigate('/cart')
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow mb-3">Smart Study Kit Generator</p>
      <h1 className="section-title max-w-3xl">Tell us how you study. We will pack the kit.</h1>
      <p className="mt-4 max-w-2xl text-[17px] text-neutral-600 dark:text-neutral-400">
        Answer four quick questions and we will pick matching items that fit your budget, with {BUNDLE_DISCOUNT}% off the bundle.
      </p>

      <div className="mt-12 grid gap-10 lg:grid-cols-[440px_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            generate(1)
          }}
          className="panel flex h-fit flex-col gap-8 lg:sticky lg:top-[120px]"
        >
          <div>
            <p className="mb-3 text-[16px] font-bold">1. Your level</p>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <button type="button" key={l.id} onClick={() => setLevel(l.id)} className={`chip ${level === l.id ? 'chip-active' : ''}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-[16px] font-bold">2. Subjects</p>
            <div className="flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => toggleSubject(s.id)}
                  className={`chip ${subjects.includes(s.id) ? 'chip-active' : ''}`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-[16px] font-bold">3. Study style</p>
            <div className="flex flex-col gap-2">
              {STYLES.map((s) => (
                <label
                  key={s.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-[14px] ${
                    style === s.id ? 'border-ink bg-neutral-50 dark:border-white dark:bg-neutral-800' : 'border-neutral-200 dark:border-neutral-700'
                  }`}
                >
                  <input type="radio" name="style" checked={style === s.id} onChange={() => setStyle(s.id)} className="accent-ink" />
                  {s.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 flex items-center justify-between text-[16px] font-bold">
              4. Budget <span className="text-[20px]">{money(budget)}</span>
            </p>
            <input
              type="range"
              min={20}
              max={150}
              step={5}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-ink dark:accent-white"
              aria-label="Budget"
            />
            <div className="mt-1 flex justify-between text-[12px] text-neutral-500">
              <span>$20</span>
              <span>$150</span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full">
            <Sparkles className="h-5 w-5" /> Generate my kit
          </button>
        </form>

        <div>
          {kit === null ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[40px] bg-cream p-10 text-center dark:bg-neutral-900">
              <Sparkles className="h-12 w-12 text-olive-deep" />
              <p className="mt-5 text-[24px] font-bold">Your kit will appear here</p>
              <p className="mt-2 max-w-sm text-neutral-500">Choose your options and press Generate. You can regenerate or remove items before adding it to your cart.</p>
            </div>
          ) : kit.length === 0 ? (
            <div className="rounded-[40px] bg-cream p-10 text-center dark:bg-neutral-900">
              <p className="text-[22px] font-bold">We could not build a kit for that budget</p>
              <p className="mt-2 text-neutral-500">Try raising your budget or choosing more subjects.</p>
              <Link to="/shop" className="btn btn-outline mt-6">
                Browse the shop instead
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[26px] font-bold">Your study kit · {kit.length} items</h2>
                <button onClick={() => generate(seed + 1)} className="chip">
                  <RefreshCw className="h-4 w-4" /> Regenerate
                </button>
              </div>

              <ul className="flex flex-col gap-4">
                {kit.map((item) => (
                  <li key={item.product.id} className="panel flex items-center gap-5 !p-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                      <ProductImage image={item.product.image} name={item.product.name} category={item.product.category} label={false} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={`/product/${item.product.id}`} className="font-semibold hover:underline">
                        {item.product.name}
                      </Link>
                      <p className="text-[13px] text-neutral-500">{item.reasons.join(' · ') || item.product.category}</p>
                    </div>
                    <p className="font-bold">{money(item.product.price)}</p>
                    <button
                      onClick={() => setKit((k) => (k ?? []).filter((x) => x.product.id !== item.product.id))}
                      aria-label={`Remove ${item.product.name}`}
                      className="rounded-full p-2 text-neutral-400 hover:bg-neutral-100 hover:text-red-600 dark:hover:bg-neutral-800"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="panel mt-6">
                <div className="mb-4 flex items-center justify-between text-[14px] text-neutral-500">
                  <span>Budget used</span>
                  <span>
                    {money(subtotal)} of {money(budget)}
                  </span>
                </div>
                <div className="mb-6 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <div className="h-full rounded-full bg-olive" style={{ width: `${Math.min(100, (subtotal / budget) * 100)}%` }} />
                </div>
                <dl className="flex flex-col gap-2 text-[15px]">
                  <div className="flex justify-between">
                    <dt className="text-neutral-500">Items</dt>
                    <dd>{money(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-green-700">
                    <dt>Study bundle ({BUNDLE_DISCOUNT}% off)</dt>
                    <dd>-{money(discount)}</dd>
                  </div>
                  <div className="flex justify-between text-[22px] font-bold">
                    <dt>Kit price</dt>
                    <dd>{money(total)}</dd>
                  </div>
                </dl>
                <button onClick={addToCart} className="btn btn-primary mt-6 w-full">
                  Add study kit to cart
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
