import type { Product } from '../types'
import { seededRandom } from './utils'

export interface StudyInput {
  level: string
  subjects: string[]
  style: string
  budget: number
  seed: number
}

export interface KitItem {
  product: Product
  score: number
  reasons: string[]
}

export const LEVELS = [
  { id: 'school', label: 'School' },
  { id: 'college', label: 'College / University' },
  { id: 'pro', label: 'Professional / self-study' },
]

export const SUBJECTS = [
  { id: 'math', label: 'Maths' },
  { id: 'science', label: 'Science' },
  { id: 'art', label: 'Art & design' },
  { id: 'languages', label: 'Languages' },
  { id: 'coding', label: 'Coding' },
  { id: 'writing', label: 'Writing & humanities' },
]

export const STYLES = [
  { id: 'visual', label: 'Visual: colour, highlights, diagrams' },
  { id: 'writing', label: 'Handwriting-heavy: long notes' },
  { id: 'digital', label: 'Digital-first with a little paper' },
]

export const BUNDLE_DISCOUNT = 8

const REQUIRED = ['Notebooks', 'Pens & Pencils']
const MAX_ITEMS = 8
const MAX_PER_CATEGORY = 2

const label = (list: { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id

export function generateStudyKit(products: Product[], input: StudyInput): KitItem[] {
  const rand = seededRandom(input.seed * 7919 + 13)

  const scored: KitItem[] = products
    .filter((p) => p.stock > 0 && p.category !== 'Gift Sets')
    .map((product) => {
      let score = 0
      const reasons: string[] = []

      input.subjects.forEach((s) => {
        if (product.tags.includes(s)) {
          score += 3
          reasons.push(`Great for ${label(SUBJECTS, s).toLowerCase()}`)
        }
      })
      if (product.tags.includes(input.level)) {
        score += 2
        reasons.push(`Suited to ${label(LEVELS, input.level).toLowerCase()}`)
      }
      if (product.tags.includes(input.style)) {
        score += 2
        reasons.push('Matches how you like to study')
      }
      if (product.tags.includes('study')) {
        score += 1.5
        reasons.push('Built for revision')
      }
      if (product.tags.includes('focus')) score += 1

      return { product, score, reasons: reasons.slice(0, 3) }
    })
    .filter((item) => item.score >= 2)
    .map((item) => ({ ...item, score: item.score + rand() * 1.5 }))
    .sort((a, b) => b.score - a.score)

  const chosen: KitItem[] = []
  let total = 0
  const count = (cat: string) => chosen.filter((c) => c.product.category === cat).length
  const add = (item: KitItem) => {
    chosen.push(item)
    total += item.product.price
  }

  // Every kit gets something to write in and something to write with, if the budget allows.
  REQUIRED.forEach((cat) => {
    const best = scored.find((i) => i.product.category === cat && total + i.product.price <= input.budget)
    if (best) add(best)
  })

  scored.forEach((item) => {
    if (chosen.includes(item)) return
    if (chosen.length >= MAX_ITEMS) return
    if (count(item.product.category) >= MAX_PER_CATEGORY) return
    if (total + item.product.price > input.budget) return
    add(item)
  })

  return chosen.sort((a, b) => a.product.category.localeCompare(b.product.category))
}
