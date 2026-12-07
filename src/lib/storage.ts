'use client'

import { useCallback, useRef, useState } from 'react'

export function readLocal<T>(key: string, initial: T): T {
  if (typeof window === 'undefined') return initial
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? initial : (JSON.parse(raw) as T)
  } catch {
    return initial
  }
}

export function writeLocal<T>(key: string, value: T) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or unavailable */
  }
}

type Updater<T> = T | ((prev: T) => T)

/**
 * useState that persists to localStorage and reloads when `key` changes
 * (used for per-user data such as wishlists).
 */
export function useLocal<T>(key: string, initial: T): [T, (v: Updater<T>) => void] {
  const initialRef = useRef(initial)
  const [state, setState] = useState(() => ({ key, val: readLocal(key, initial) }))

  let current = state
  if (state.key !== key) {
    current = { key, val: readLocal(key, initialRef.current) }
    setState(current)
  }

  const set = useCallback(
    (v: Updater<T>) => {
      setState((prev) => {
        const base = prev.key === key ? prev.val : readLocal(key, initialRef.current)
        const next = typeof v === 'function' ? (v as (p: T) => T)(base) : v
        writeLocal(key, next)
        return { key, val: next }
      })
    },
    [key],
  )

  return [current.val, set]
}
