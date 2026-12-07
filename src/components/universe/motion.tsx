'use client'

/** Framer Motion helpers: scroll reveals and a pointer-driven 3D tilt. */
import { domAnimation, LazyMotion, m, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import type { PointerEvent, ReactNode } from 'react'

interface Props {
  children: ReactNode
  className?: string
  /** Stagger delay in seconds. */
  delay?: number
}

export function Reveal({ children, className, delay = 0 }: Props) {
  const reduce = useReducedMotion()
  return (
    <LazyMotion features={domAnimation} strict>
      <m.div
        className={className}
        initial={reduce ? false : { opacity: 0, y: 34, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ type: 'spring', stiffness: 110, damping: 18, delay }}
      >
        {children}
      </m.div>
    </LazyMotion>
  )
}

/** Tilts toward a mouse pointer. Touch and reduced-motion users get a still card. */
export function Tilt({ children, className = '', max = 9 }: Props & { max?: number }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const spring = { stiffness: 220, damping: 20 }
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-max, max]), spring)
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [max, -max]), spring)
  const lift = useSpring(0, spring)

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - r.left) / r.width - 0.5)
    y.set((e.clientY - r.top) / r.height - 0.5)
    lift.set(-6)
  }
  const leave = () => {
    x.set(0)
    y.set(0)
    lift.set(0)
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <m.div className={className} onPointerMove={move} onPointerLeave={leave} style={{ rotateX, rotateY, y: lift, transformPerspective: 900 }}>
        {children}
      </m.div>
    </LazyMotion>
  )
}
