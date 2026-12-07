'use client'

import { useEffect, useState } from 'react'

const KEY = 'nb_theme'

function initial(): boolean {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return saved === 'dark'
  } catch {
    /* ignore */
  }
  return false
}

export function useTheme(): [boolean, () => void] {
  const [dark, setDark] = useState(initial)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem(KEY, dark ? 'dark' : 'light')
    } catch {
      /* ignore */
    }
  }, [dark])

  return [dark, () => setDark((d) => !d)]
}
