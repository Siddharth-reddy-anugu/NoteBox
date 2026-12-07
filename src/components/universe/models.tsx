'use client'

/**
 * Procedural 3D stationery. Everything is built from three.js geometry, so there are
 * no model or texture files to download. Each model is roughly 2 units across.
 */
import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PALETTE } from './palette'

type V3 = [number, number, number]

interface PartProps {
  color: string
  position?: V3
  rotation?: V3
  metal?: boolean
}

/** Glossy "toy plastic" finish shared by every part. */
function Finish({ color, metal }: { color: string; metal?: boolean }) {
  return <meshStandardMaterial color={color} roughness={metal ? 0.28 : 0.42} metalness={metal ? 0.65 : 0.02} />
}

function Box({ size, radius = 0.06, color, metal, ...rest }: PartProps & { size: V3; radius?: number }) {
  const [w, h, d] = size
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)), [w, h, d, radius])
  return (
    <mesh geometry={geometry} {...rest}>
      <Finish color={color} metal={metal} />
    </mesh>
  )
}

function Cyl({ r, r2 = r, h, seg = 28, color, metal, ...rest }: PartProps & { r: number; r2?: number; h: number; seg?: number }) {
  return (
    <mesh {...rest}>
      <cylinderGeometry args={[r, r2, h, seg]} />
      <Finish color={color} metal={metal} />
    </mesh>
  )
}

export function Notebook({ cover = PALETTE.coral, band = PALETTE.ink }: { cover?: string; band?: string }) {
  return (
    <group>
      <Box size={[1.5, 2, 0.08]} color={cover} position={[0, 0, 0.17]} />
      <Box size={[1.42, 1.9, 0.28]} radius={0.03} color={PALETTE.cream} position={[0.02, 0, 0]} />
      <Box size={[1.5, 2, 0.08]} color={cover} position={[0, 0, -0.17]} />
      <Box size={[0.14, 2, 0.42]} color={cover} position={[-0.72, 0, 0]} />
      {/* elastic band, label and bookmark */}
      <Box size={[0.1, 2.03, 0.46]} radius={0.02} color={band} position={[0.46, 0, 0]} />
      <Box size={[0.82, 0.46, 0.03]} color={PALETTE.cream} position={[-0.13, 0.4, 0.22]} />
      <Box size={[0.54, 0.05, 0.02]} radius={0.01} color={PALETTE.ink} position={[-0.17, 0.47, 0.245]} />
      <Box size={[0.4, 0.05, 0.02]} radius={0.01} color={PALETTE.olive} position={[-0.24, 0.33, 0.245]} />
      <Box size={[0.13, 0.5, 0.03]} radius={0.01} color={PALETTE.sun} position={[0.1, -1.16, 0]} />
    </group>
  )
}

export function SpiralPad({ cover = PALETTE.sky }: { cover?: string }) {
  return (
    <group>
      <Box size={[1.5, 1.9, 0.07]} color={cover} position={[0, 0, -0.1]} />
      <Box size={[1.42, 1.82, 0.14]} radius={0.02} color={PALETTE.cream} />
      {[0.45, 0.2, -0.05, -0.3, -0.55].map((y) => (
        <Box key={y} size={[1.05, 0.03, 0.01]} radius={0.004} color={PALETTE.sky} position={[0.04, y, 0.075]} />
      ))}
      <Box size={[1.5, 0.34, 0.05]} color={cover} position={[0, 0.78, 0.07]} />
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-0.61 + i * 0.175, 0.95, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.15, 0.025, 8, 24]} />
          <Finish color={PALETTE.steel} metal />
        </mesh>
      ))}
    </group>
  )
}

export function Pencil({ body = PALETTE.sun }: { body?: string }) {
  return (
    <group>
      <Cyl r={0.17} h={2.1} seg={6} color={body} />
      <Cyl r={0.175} h={0.22} color={PALETTE.steel} metal position={[0, 1.15, 0]} />
      <Cyl r={0.165} h={0.24} color={PALETTE.pink} position={[0, 1.37, 0]} />
      <mesh position={[0, 1.49, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Finish color={PALETTE.pink} />
      </mesh>
      <Cyl r={0.17} r2={0.055} h={0.38} seg={6} color={PALETTE.wood} position={[0, -1.24, 0]} />
      <Cyl r={0.055} r2={0} h={0.14} seg={6} color={PALETTE.ink} position={[0, -1.5, 0]} />
    </group>
  )
}

export function Pen({ body = PALETTE.lilac }: { body?: string }) {
  return (
    <group>
      <Cyl r={0.15} h={1.8} color={body} />
      <Cyl r={0.17} h={0.7} color={PALETTE.ink} position={[0, 0.72, 0]} />
      <mesh position={[0, 1.07, 0]}>
        <sphereGeometry args={[0.17, 24, 16]} />
        <Finish color={PALETTE.ink} />
      </mesh>
      <Box size={[0.07, 0.78, 0.05]} radius={0.02} color={PALETTE.sun} metal position={[0, 0.66, 0.21]} />
      <Cyl r={0.158} h={0.08} color={PALETTE.sun} metal position={[0, 0.33, 0]} />
      <Cyl r={0.15} r2={0.05} h={0.34} color={PALETTE.steel} metal position={[0, -1.07, 0]} />
      <mesh position={[0, -1.26, 0]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <Finish color={PALETTE.ink} />
      </mesh>
    </group>
  )
}

export function PaperPlane({ color = '#ffffff' }: { color?: string }) {
  const [wings, keel] = useMemo(() => {
    const make = (v: number[]) => {
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
      g.computeVertexNormals()
      return g
    }
    return [
      make([1.3, 0, 0, -1, 0.25, 0.95, -0.75, 0.02, 0.08, 1.3, 0, 0, -0.75, 0.02, -0.08, -1, 0.25, -0.95]),
      make([1.3, 0, 0, -0.75, 0.02, 0.08, -0.72, -0.48, 0, 1.3, 0, 0, -0.72, -0.48, 0, -0.75, 0.02, -0.08]),
    ]
  }, [])
  return (
    <group>
      <mesh geometry={wings}>
        <meshStandardMaterial color={color} side={THREE.DoubleSide} flatShading roughness={0.7} />
      </mesh>
      <mesh geometry={keel}>
        <meshStandardMaterial color={PALETTE.sky} side={THREE.DoubleSide} flatShading roughness={0.7} />
      </mesh>
    </group>
  )
}

export function Eraser() {
  return (
    <group>
      <Box size={[1.7, 0.9, 0.55]} radius={0.16} color={PALETTE.pink} />
      <Box size={[0.9, 0.94, 0.59]} radius={0.05} color={PALETTE.sky} position={[0.22, 0, 0]} />
      <Box size={[0.9, 0.16, 0.6]} radius={0.02} color={PALETTE.cream} position={[0.22, 0, 0]} />
    </group>
  )
}

export function Ruler({ color = PALETTE.mint }: { color?: string }) {
  return (
    <group>
      <Box size={[0.52, 2.6, 0.1]} radius={0.04} color={color} />
      {Array.from({ length: 17 }, (_, i) => (
        <Box key={i} size={[i % 4 === 0 ? 0.24 : 0.14, 0.025, 0.02]} radius={0.004} color={PALETTE.ink} position={[i % 4 === 0 ? -0.12 : -0.17, -1.12 + i * 0.14, 0.055]} />
      ))}
    </group>
  )
}

export function TapeRoll({ color = PALETTE.mint }: { color?: string }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape().absarc(0, 0, 0.85, 0, Math.PI * 2, false)
    shape.holes.push(new THREE.Path().absarc(0, 0, 0.42, 0, Math.PI * 2, true))
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 40 })
    g.center()
    return g
  }, [])
  return (
    <group>
      <mesh geometry={geometry}>
        <Finish color={color} />
      </mesh>
      <mesh>
        <torusGeometry args={[0.42, 0.07, 12, 40]} />
        <Finish color={PALETTE.cream} />
      </mesh>
    </group>
  )
}

export function Star({ color = PALETTE.sun }: { color?: string }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.9 : 0.43
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.14, bevelSegments: 4 })
    g.center()
    return g
  }, [])
  return (
    <mesh geometry={geometry}>
      <Finish color={color} />
    </mesh>
  )
}

export function Paperclip({ color = PALETTE.lilac }: { color?: string }) {
  const geometry = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>()
    const v = (x: number, y: number) => new THREE.Vector3(x, y, 0)
    const line = (a: THREE.Vector3, b: THREE.Vector3) => path.add(new THREE.LineCurve3(a, b))
    const bend = (a: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, b: THREE.Vector3) => path.add(new THREE.CubicBezierCurve3(a, c, d, b))
    line(v(0.12, 0.45), v(0.12, -0.55))
    bend(v(0.12, -0.55), v(0.12, -0.82), v(-0.28, -0.82), v(-0.28, -0.55))
    line(v(-0.28, -0.55), v(-0.28, 0.7))
    bend(v(-0.28, 0.7), v(-0.28, 1.18), v(0.42, 1.18), v(0.42, 0.7))
    line(v(0.42, 0.7), v(0.42, -0.7))
    bend(v(0.42, -0.7), v(0.42, -1.3), v(-0.52, -1.3), v(-0.52, -0.7))
    line(v(-0.52, -0.7), v(-0.52, 0.45))
    return new THREE.TubeGeometry(path, 260, 0.065, 10, false)
  }, [])
  return (
    <mesh geometry={geometry}>
      <Finish color={color} metal />
    </mesh>
  )
}
