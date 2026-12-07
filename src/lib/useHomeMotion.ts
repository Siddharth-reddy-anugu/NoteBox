'use client'

import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger)

/**
 * GSAP choreography for the landing page, driven by data attributes:
 *   data-hero       intro sequence, in DOM order
 *   data-word       headline words
 *   data-draw       SVG strokes that draw themselves
 *   data-parallax   scroll drift; the value is the distance in px
 *   data-float      gentle idle bobbing
 * Nothing runs when the visitor prefers reduced motion.
 */
export function useHomeMotion(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 1024px)' }, (ctx) => {
        const { ok, wide } = ctx.conditions as { ok: boolean; wide: boolean }
        if (!ok) return

        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from('[data-word]', { yPercent: 115, rotate: 5, duration: 0.85, stagger: 0.065 }, 0.1)
          .from('[data-hero]', { y: 26, autoAlpha: 0, duration: 0.7, stagger: 0.09 }, 0.35)
          .fromTo('[data-draw]', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, 0.9)

        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          const distance = Number(el.dataset.parallax) * (wide ? 1 : 0.4)
          gsap.fromTo(
            el,
            { y: distance },
            { y: -distance, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.8 } },
          )
        })

        gsap.utils.toArray<HTMLElement>('[data-float]').forEach((el, i) => {
          const tween = gsap.to(el, { y: '+=12', rotation: i % 2 ? '+=8' : '-=8', duration: 2.2 + (i % 3) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true })
          // Only animate while on screen.
          ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (self) => (self.isActive ? tween.play() : tween.pause()) })
        })
      })

      return () => mm.revert()
    },
    { scope },
  )
}
