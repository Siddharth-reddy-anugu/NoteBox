'use client'

export default function Stars({ rating, className = '' }: { rating: number; className?: string }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  const empty = Math.max(0, 5 - full - (half ? 1 : 0))
  return (
    <span className={`text-[15px] tracking-[0.2em] text-olive-deep ${className}`} aria-label={`${rating.toFixed(1)} out of 5`}>
      {'★'.repeat(full)}
      {half && <span className="text-[13px]">½</span>}
      {'☆'.repeat(empty)}
    </span>
  )
}
