import type { MysteryTier } from '../data/plans'
import type { Product } from '../types'
import { shuffle } from './utils'

/**
 * Picks the contents of one mystery box. Tries many random combinations and keeps the one whose
 * retail value is closest to (but not below) the tier's guaranteed value.
 */
export function pickMystery(products: Product[], tier: MysteryTier, theme: string): string[] {
  const pool = products.filter((p) => p.stock > 0 && p.category !== 'Gift Sets')
  if (pool.length === 0) return []

  const themed = theme === 'any' ? [] : pool.filter((p) => p.tags.includes(theme))
  const target = tier.price * tier.valueMultiplier

  let best: Product[] = []
  let bestScore = -Infinity

  for (let attempt = 0; attempt < 80; attempt++) {
    const first = shuffle(themed)
    const rest = shuffle(pool.filter((p) => !first.includes(p)))
    const picks = [...first, ...rest].slice(0, tier.items)
    const value = picks.reduce((s, p) => s + p.price, 0)
    const score = value >= target ? 10000 - (value - target) : value
    if (score > bestScore) {
      best = picks
      bestScore = score
    }
  }

  return best.map((p) => p.id)
}
