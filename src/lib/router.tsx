import { useEffect, useState, type AnchorHTMLAttributes, type ReactNode } from 'react'

export interface Loc {
  path: string
  params: URLSearchParams
}

function readLocation(): Loc {
  const raw = window.location.hash.replace(/^#/, '') || '/'
  const [p, q = ''] = raw.split('?')
  return { path: p.startsWith('/') ? p : '/' + p, params: new URLSearchParams(q) }
}

export function useLocation(): Loc {
  const [loc, setLoc] = useState<Loc>(readLocation)
  useEffect(() => {
    const onChange = () => setLoc(readLocation())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return loc
}

export function navigate(to: string, opts?: { replace?: boolean }) {
  if (opts?.replace) window.location.replace('#' + to)
  else window.location.hash = to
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
    <a href={'#' + to} {...rest}>
      {children}
    </a>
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
