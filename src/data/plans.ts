import type { Interval } from '../types'

export interface Plan {
  id: string
  name: string
  monthly: number
  blurb: string
  perks: string[]
  highlight?: boolean
}

export const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter Stack',
    monthly: 12,
    blurb: 'A small monthly refill of everyday essentials.',
    perks: ['3 curated stationery items', 'Free shipping', 'Skip or pause any month', 'Member-only colourways'],
  },
  {
    id: 'creator',
    name: 'Creator Crate',
    monthly: 24,
    blurb: 'Our most popular box for makers and note-takers.',
    perks: ['5 curated items, 1 premium pick', 'Free shipping', '10% off the full shop', 'Early access to new drops'],
    highlight: true,
  },
  {
    id: 'studio',
    name: 'Studio Pro',
    monthly: 39,
    blurb: 'A generous box for artists, planners and power users.',
    perks: ['8 curated items, 2 premium picks', 'Free express shipping', '15% off the full shop', 'Free gift wrapping'],
  },
]

export const INTERVALS: { id: Interval; label: string; months: number; save: number }[] = [
  { id: 'monthly', label: 'Monthly', months: 1, save: 0 },
  { id: 'quarterly', label: 'Every 3 months', months: 3, save: 10 },
]

/** Price charged per delivery for a plan and interval. */
export function planPrice(plan: Plan, interval: Interval) {
  const cfg = INTERVALS.find((i) => i.id === interval) ?? INTERVALS[0]
  const full = plan.monthly * cfg.months
  return Math.round(full * (1 - cfg.save / 100) * 100) / 100
}

export interface MysteryTier {
  id: string
  name: string
  price: number
  items: number
  /** Retail value is guaranteed to be at least price * valueMultiplier. */
  valueMultiplier: number
  blurb: string
}

export const MYSTERY_TIERS: MysteryTier[] = [
  { id: 'curious', name: 'Curious', price: 19, items: 4, valueMultiplier: 1.5, blurb: 'A little surprise to brighten your desk.' },
  { id: 'adventurer', name: 'Adventurer', price: 34, items: 6, valueMultiplier: 1.6, blurb: 'Six handpicked items across the shop.' },
  { id: 'legend', name: 'Legend', price: 59, items: 9, valueMultiplier: 1.8, blurb: 'Nine items including a premium pick.' },
]

export const MYSTERY_THEMES = [
  { id: 'any', label: 'Surprise me' },
  { id: 'art', label: 'Art & sketching' },
  { id: 'study', label: 'Study & school' },
  { id: 'pro', label: 'Office & planning' },
  { id: 'writing', label: 'Writing & journaling' },
]
