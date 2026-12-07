'use client'

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useMediaQuery } from '../../lib/useMediaQuery'

// three.js is only downloaded when the landing page needs it.
const StationeryScene = lazy(() => import('./StationeryScene'))

/** If WebGL or the 3D chunk fails, the page simply carries on without the 3D layer. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export default function HeroUniverse() {
  const ref = useRef<HTMLDivElement>(null)
  const wide = useMediaQuery('(min-width: 1024px)')
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [active, setActive] = useState(true)
  const [supported] = useState(hasWebGL)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {supported && (
        <SceneBoundary>
          <Suspense fallback={null}>
            <StationeryScene host={ref} wide={wide} active={active} still={still} />
          </Suspense>
        </SceneBoundary>
      )}
    </div>
  )
}
