'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import { Eraser, Notebook, PaperPlane, Paperclip, Pen, Pencil, Ruler, SpiralPad, Star, TapeRoll } from './models'
import { PALETTE } from './palette'

type Anchor = 'copy' | 'cta' | 'grid'

interface Spot {
  /** Which part of the hero the object floats beside (matches a data-anchor attribute). */
  anchor: Anchor
  /** Point on that element (0,0 top-left, 1,1 bottom-right) plus an offset in CSS pixels. */
  at: [number, number, number, number]
  /** Approximate on-screen size in CSS pixels. */
  px: number
  /** 0 = far, 1 = near. Nearer objects react more to the pointer and to scrolling. */
  depth: number
  rot: [number, number, number]
  model: ReactNode
}

/* Spots sit in the gutters and gaps of the hero so that copy, buttons and price pills stay readable.
   They follow the layout, so they stay in place when text wraps differently. */
const WIDE: Spot[] = [
  { anchor: 'copy', at: [0, 0, -70, 80], px: 120, depth: 0.7, rot: [0.2, 0.5, 0.35], model: <Pencil /> },
  { anchor: 'copy', at: [0, 1, -76, -80], px: 100, depth: 0.5, rot: [0.5, -0.5, -0.35], model: <TapeRoll /> },
  { anchor: 'copy', at: [0.74, 0, 0, -28], px: 100, depth: 0.45, rot: [0.45, -0.5, -0.12], model: <PaperPlane /> },
  { anchor: 'grid', at: [0.22, 1, 0, 30], px: 100, depth: 0.4, rot: [0.15, 0.55, -0.22], model: <Notebook /> },
  { anchor: 'copy', at: [0.86, 1, 0, 58], px: 110, depth: 0.4, rot: [0.25, 0.3, -0.95], model: <Pen /> },
  { anchor: 'grid', at: [1, 0, 50, 40], px: 135, depth: 1, rot: [0.2, -0.55, 0.24], model: <SpiralPad /> },
  { anchor: 'grid', at: [1, 0.55, 66, 0], px: 145, depth: 0.75, rot: [0.15, -0.4, -0.45], model: <Ruler /> },
  { anchor: 'grid', at: [0.92, 1, 0, 30], px: 95, depth: 0.4, rot: [0.5, -0.45, 0.3], model: <Eraser /> },
  { anchor: 'copy', at: [0.5, 1, 0, 58], px: 54, depth: 0.35, rot: [0.2, 0.4, 0.2], model: <Star /> },
  { anchor: 'grid', at: [0.49, 0, 0, -26], px: 48, depth: 0.3, rot: [0.1, -0.4, -0.2], model: <Star color={PALETTE.pink} /> },
  { anchor: 'grid', at: [1, 0.86, 58, 0], px: 68, depth: 0.35, rot: [0.2, 0.4, 0.6], model: <Paperclip /> },
]

/* Phones and tablets: fewer, smaller objects beside the buttons and in the gaps around the photos. */
const NARROW: Spot[] = [
  { anchor: 'copy', at: [0.87, 0, 0, 0], px: 66, depth: 0.2, rot: [0.45, -0.5, -0.12], model: <PaperPlane /> },
  { anchor: 'cta', at: [1, 0.22, -26, 0], px: 66, depth: 0.25, rot: [0.15, -0.5, 0.25], model: <Notebook /> },
  { anchor: 'cta', at: [0.8, 0.82, 0, 0], px: 58, depth: 0.2, rot: [0.2, 0.3, -0.8], model: <Pencil /> },
  { anchor: 'grid', at: [0.5, 0, 0, -20], px: 30, depth: 0.1, rot: [0.2, 0.4, 0.2], model: <Star /> },
  { anchor: 'grid', at: [0, 1, 28, 24], px: 46, depth: 0.15, rot: [0.5, 0.4, -0.4], model: <TapeRoll /> },
  { anchor: 'grid', at: [0.5, 1, 0, 26], px: 50, depth: 0.2, rot: [0.5, 0.45, 0.3], model: <Eraser /> },
  { anchor: 'grid', at: [1, 1, -40, 22], px: 62, depth: 0.15, rot: [0.2, -0.4, 1.1], model: <Pen /> },
]

type Rect = { x: number; y: number; w: number; h: number }
type Anchors = Partial<Record<Anchor, Rect>>

/** Layout positions of the anchors relative to the hero. offset* values ignore CSS transforms. */
function useAnchors(host: RefObject<HTMLElement | null>) {
  const anchors = useRef<Anchors>({})
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const hero = host.current?.parentElement
    if (!hero) return
    const els = Array.from(hero.querySelectorAll<HTMLElement>('[data-anchor]'))
    const measure = () => {
      for (const el of els) {
        let x = 0
        let y = 0
        for (let n: HTMLElement | null = el; n && n !== hero; n = n.offsetParent as HTMLElement | null) {
          x += n.offsetLeft
          y += n.offsetTop
        }
        anchors.current[el.dataset.anchor as Anchor] = { x, y, w: el.offsetWidth, h: el.offsetHeight }
      }
      invalidate()
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(hero)
    els.forEach((el) => ro.observe(el))
    return () => ro.disconnect()
  }, [host, invalidate])
  return anchors
}

function Stage({ spots, motion, still, host }: { spots: Spot[]; motion: RefObject<Motion>; still: boolean; host: RefObject<HTMLElement | null> }) {
  const anchors = useAnchors(host)
  return spots.map((spot, i) => <Floater key={`${spots.length}-${i}`} spot={spot} index={i} anchors={anchors} motion={motion} still={still} />)
}

interface Motion {
  /** Pointer position in the range -1..1. */
  px: number
  py: number
  /** How far the hero has scrolled out of view, 0..1. */
  scroll: number
}

function Floater({ spot, index, anchors, motion, still }: { spot: Spot; index: number; anchors: RefObject<Anchors>; motion: RefObject<Motion>; still: boolean }) {
  const ref = useRef<THREE.Group>(null)
  const intro = useRef({ v: still ? 1 : 0 })
  const eased = useRef({ x: 0, y: 0, s: 0 })
  const viewport = useThree((s) => s.viewport)
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    if (still) {
      intro.current.v = 1
      invalidate()
      return
    }
    const tween = gsap.to(intro.current, { v: 1, duration: 1.4, delay: 0.25 + index * 0.09, ease: 'elastic.out(1, 0.65)' })
    return () => {
      tween.kill()
    }
  }, [still, index, invalidate])

  useFrame((state, delta) => {
    const g = ref.current
    const box = anchors.current[spot.anchor]
    if (!g) return
    g.visible = !!box
    if (!box) return
    const unit = viewport.width / size.width // world units per CSS pixel
    const t = still ? 0 : state.clock.elapsedTime
    const m = motion.current
    const e = eased.current
    const dt = Math.min(delta, 0.05)
    e.x = THREE.MathUtils.damp(e.x, still ? 0 : m.px, 4, dt)
    e.y = THREE.MathUtils.damp(e.y, still ? 0 : m.py, 4, dt)
    e.s = THREE.MathUtils.damp(e.s, still ? 0 : m.scroll, 6, dt)

    const phase = index * 1.7
    const pull = 8 + spot.depth * 26 // pixels of pointer travel
    const bob = Math.sin(t * 0.9 + phase) * 9
    const [fx, fy, dx, dy] = spot.at
    const x = box.x + fx * box.w + dx - size.width / 2 + e.x * pull
    const y = size.height / 2 - (box.y + fy * box.h + dy) - e.y * pull + bob * (0.4 + spot.depth * 0.6) + e.s * spot.depth * 170
    g.position.set(x * unit, y * unit, 0)

    const v = intro.current.v
    g.scale.setScalar(Math.max(0.0001, v) * (spot.px / 2.3) * unit)
    g.rotation.set(
      spot.rot[0] + Math.sin(t * 0.55 + phase) * 0.14 + e.y * 0.3 * spot.depth + e.s * 0.7,
      spot.rot[1] + Math.cos(t * 0.45 + phase) * 0.22 + e.x * 0.45 * spot.depth + (1 - v) * 2.4,
      spot.rot[2] + Math.sin(t * 0.35 + phase) * 0.08,
    )
  })

  return <group ref={ref}>{spot.model}</group>
}

function useMotionInput(host: RefObject<HTMLElement | null>) {
  const motion = useRef<Motion>({ px: 0, py: 0, scroll: 0 })
  useEffect(() => {
    // The canvas ignores pointer events (so links stay clickable); listen on the window instead.
    const onPointer = (e: PointerEvent) => {
      motion.current.px = (e.clientX / window.innerWidth) * 2 - 1
      motion.current.py = (e.clientY / window.innerHeight) * 2 - 1
    }
    const rest = (e: PointerEvent) => {
      if (e.pointerType === 'touch') motion.current.px = motion.current.py = 0
    }
    const onScroll = () => {
      const r = host.current?.getBoundingClientRect()
      if (r && r.height) motion.current.scroll = THREE.MathUtils.clamp((100 - r.top) / r.height, 0, 1)
    }
    onScroll()
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerup', rest, { passive: true })
    window.addEventListener('pointercancel', rest, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerup', rest)
      window.removeEventListener('pointercancel', rest)
      window.removeEventListener('scroll', onScroll)
    }
  }, [host])
  return motion
}

interface Props {
  host: RefObject<HTMLElement | null>
  wide: boolean
  active: boolean
  still: boolean
}

export default function StationeryScene({ host, wide, active, still }: Props) {
  const motion = useMotionInput(host)
  const spots = wide ? WIDE : NARROW
  return (
    <Canvas
      flat
      // Render continuously only while visible; with reduced motion draw on demand.
      frameloop={still ? 'demand' : active ? 'always' : 'never'}
      dpr={[1, wide ? 1.75 : 1.5]}
      camera={{ position: [0, 0, 20], fov: 24 }}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: 'none' }}
      // R3F measures with getBoundingClientRect; offsetSize keeps CSS transforms from affecting it.
      resize={{ offsetSize: true, scroll: false }}
    >
      <hemisphereLight args={['#ffffff', '#b7a6dc', 1.7]} />
      <directionalLight position={[5, 8, 10]} intensity={1.4} />
      <directionalLight position={[-8, -2, 4]} intensity={0.45} color="#ffd9c7" />
      <Stage spots={spots} host={host} motion={motion} still={still} />
    </Canvas>
  )
}
