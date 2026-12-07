'use client'

import NextLink from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { type AnchorHTMLAttributes, type ReactNode } from 'react'

export interface Loc {
  path: string
  params: URLSearchParams
}

export function useLocation(): Loc {
  const pathname = usePathname() || '/'
  const searchParams = useSearchParams()
  return {
    path: pathname,
    params: new URLSearchParams(searchParams?.toString() ?? ''),
  }
}

export function navigate(to: string, opts?: { replace?: boolean }) {
  if (typeof window === 'undefined') return
  if (opts?.replace) {
    window.history.replaceState(null, '', to)
    window.dispatchEvent(new PopStateEvent('popstate'))
  } else {
    window.location.assign(to)
  }
}

export function useNavigate() {
  const router = useRouter()
  return (to: string, opts?: { replace?: boolean }) => {
    if (opts?.replace) router.replace(to)
    else router.push(to)
  }
}

export function matchRoute(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean)
  const b = path.split('/').filter(Boolean)
  if (a.length !== b.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i])
    else if (a[i] !== b[i]) return null
  }
  return params
}

type LinkProps = { to: string; children?: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>

export function Link({ to, children, ...rest }: LinkProps) {
  return (
    <NextLink href={to} {...rest}>
      {children}
    </NextLink>
  )
}

/** Build a URL with query parameters, dropping empty values. */
export function withQuery(path: string, values: Record<string, string | undefined>) {
  const p = new URLSearchParams()
  Object.entries(values).forEach(([k, v]) => {
    if (v !== undefined && v !== '') p.set(k, v)
  })
  const q = p.toString()
  return q ? `${path}?${q}` : path
}
