import type { Coupon, Product, Review } from '../types'

export const money = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

export const round2 = (n: number) => Math.round(n * 100) / 100

export const FREE_SHIPPING_OVER = 50
export const FLAT_SHIPPING = 5

export const shippingFor = (subtotal: number, freeOver = FREE_SHIPPING_OVER, flat = FLAT_SHIPPING) =>
  subtotal === 0 || subtotal >= freeOver ? 0 : flat

export const COUPONS: Record<string, { percent: number; label: string }> = {
  NOTE10: { percent: 10, label: '10% off your order' },
  WELCOME15: { percent: 15, label: '15% welcome discount' },
  STUDY20: { percent: 20, label: '20% student discount' },
}

export function discountPercentOf(p: Product) {
  return p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
}

/** Average rating that blends the seeded rating with real customer reviews. */
export function ratingOf(p: Product, reviews: Review[]) {
  const mine = reviews.filter((r) => r.productId === p.id)
  const count = p.reviews + mine.length
  if (count === 0) return { rating: 0, count: 0 }
  const sum = p.rating * p.reviews + mine.reduce((s, r) => s + r.rating, 0)
  return { rating: sum / count, count }
}

export function seededRandom(seed: number) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function shuffle<T>(arr: T[], rand: () => number = Math.random) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

export function addMonths(date: Date, months: number) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + months)
  return d
}

export async function sha256(text: string) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    // Non-secure contexts have no crypto.subtle; fall back to a simple (non-cryptographic) hash.
    let h = 5381
    for (let i = 0; i < text.length; i++) h = (h * 33) ^ text.charCodeAt(i)
    return 'x' + (h >>> 0).toString(16)
  }
}

export function calcTotals(
  subtotal: number,
  coupon: string,
  coupons?: Coupon[],
  shippingCfg?: { freeOver?: number; flat?: number },
) {
  const code = coupon.trim().toUpperCase()
  let percent = 0
  if (code) {
    if (coupons) {
      const found = coupons.find((c) => c.code.toUpperCase() === code && c.active)
      if (found && (!found.minOrder || subtotal >= found.minOrder)) percent = found.percent
    } else {
      percent = COUPONS[code]?.percent ?? 0
    }
  }
  const discount = round2((subtotal * percent) / 100)
  const shipping = shippingFor(
    round2(subtotal - discount),
    shippingCfg?.freeOver ?? FREE_SHIPPING_OVER,
    shippingCfg?.flat ?? FLAT_SHIPPING,
  )
  return { percent, discount, shipping, total: round2(subtotal - discount + shipping) }
}
