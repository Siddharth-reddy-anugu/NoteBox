'use client'

import { useState } from 'react'
import { categoryIcon } from '../lib/categories'

const TINTS = ['#e7e3d3', '#d9e4dd', '#e9dcd2', '#dde3ee', '#eadbe3', '#e3e8d0']

function tintFor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return TINTS[h % TINTS.length]
}

interface Props {
  image: string
  name: string
  category: string
  className?: string
  /** Show the product name on the fallback tile. */
  label?: boolean
}

/** Product photo that degrades to a tinted tile with a category icon if the image fails to load. */
export default function ProductImage({ image, name, category, className = '', label = true }: Props) {
  const [failedSrc, setFailedSrc] = useState('')
  const failed = failedSrc === image
  const Icon = categoryIcon(category)

  if (failed || !image) {
    return (
      <div
        role="img"
        aria-label={name}
        className={`flex flex-col items-center justify-center gap-3 p-4 text-center text-neutral-700 ${className}`}
        style={{ background: tintFor(name) }}
      >
        <Icon className="h-1/4 w-1/4 min-h-6 min-w-6 opacity-60" />
        {label && <span className="line-clamp-2 max-w-[80%] text-[13px] font-medium opacity-70">{name}</span>}
      </div>
    )
  }

  return (
    <img
      src={image}
      alt={name}
      loading="lazy"
      onError={() => setFailedSrc(image)}
      className={`object-cover ${className}`}
    />
  )
}
