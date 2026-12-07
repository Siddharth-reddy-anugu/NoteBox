'use client'

/** Hand-drawn style SVG accents. All are decorative and hidden from screen readers. */
const INK = '#1b1b22'
const base = { 'aria-hidden': true, focusable: false } as const
const line = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

type P = { className?: string }

export function Sparkle({ className, color = '#ffc94d' }: P & { color?: string }) {
  return (
    <svg {...base} viewBox="0 0 48 48" className={className}>
      <path d="M24 3c2.500 13 8 18.500 21 21-13 2.500-18.500 8-21 21-2.500-13-8-18.500-21-21 13-2.500 18.500-8 21-21z" fill={color} {...line} />
    </svg>
  )
}

/** Underline that draws itself under a headline phrase. */
export function Scribble({ className }: P) {
  return (
    <svg {...base} viewBox="0 0 300 24" preserveAspectRatio="none" className={className}>
      <path data-draw d="M5 15C60 5 122 4 168 9s84 6 127-3" pathLength={1} fill="none" stroke="#ff7a66" strokeWidth={7} strokeLinecap="round" />
    </svg>
  )
}

export function ToolsArt({ className }: P) {
  return (
    <svg {...base} viewBox="0 0 120 120" className={className}>
      <g transform="rotate(38 45 62)">
        <path d="M34 22h22v66L45 108 34 88z" fill="#ffc94d" {...line} />
        <path d="M34 22v-8a6 6 0 0 1 6-6h10a6 6 0 0 1 6 6v8z" fill="#ff9fc2" {...line} />
        <path d="M34 88h22L45 108z" fill="#efc391" {...line} />
      </g>
      <g transform="rotate(-24 82 62)">
        <rect x="70" y="14" width="24" height="94" rx="5" fill="#5ed3a8" {...line} />
        <path d="M70 30h11M70 46h7M70 62h11M70 78h7M70 94h11" {...line} />
      </g>
    </svg>
  )
}

export function StudyArt({ className }: P) {
  return (
    <svg {...base} viewBox="0 0 120 120" className={className}>
      <g transform="rotate(-9 60 66)">
        <rect x="24" y="26" width="70" height="84" rx="9" fill="#6fb4ff" {...line} />
        <path d="M38 26v84" {...line} />
        <rect x="48" y="42" width="34" height="22" rx="4" fill="#fff8e7" {...line} />
        <path d="M54 50h22M54 56h14" {...line} />
      </g>
      <path d="M96 6c2 12 6 16 18 18-12 2-16 6-18 18-2-12-6-16-18-18 12-2 16-6 18-18z" fill="#ffc94d" {...line} />
    </svg>
  )
}

export function GiftArt({ className }: P) {
  return (
    <svg {...base} viewBox="0 0 120 120" className={className}>
      <rect x="24" y="52" width="72" height="56" rx="7" fill="#a78bfa" {...line} />
      <rect x="16" y="38" width="88" height="20" rx="6" fill="#c4b0ff" {...line} />
      <path d="M52 38h16v70H52z" fill="#ffc94d" {...line} />
      <path d="M60 37C46 8 22 20 34 33c6 6 18 5 26 4zM60 37c14-29 38-17 26-4-6 6-18 5-26 4z" fill="#ff7a66" {...line} />
    </svg>
  )
}

export function BoxArt({ className }: P) {
  return (
    <svg {...base} viewBox="0 0 160 130" className={className}>
      <path d="M58 18l14-12 12 62-14 4z" fill="#ffc94d" {...line} />
      <path d="M88 16l22 6-12 52-22-6z" fill="#6fb4ff" {...line} />
      <path d="M28 56l52 18v50l-52-20z" fill="#d9a869" {...line} />
      <path d="M132 56L80 74v50l52-20z" fill="#efc391" {...line} />
      <path d="M28 56L8 74l52 20 20-20zM132 56l20 18-52 20-20-20z" fill="#f6d7ae" {...line} />
    </svg>
  )
}

export function Plane({ className, color = '#ffffff' }: P & { color?: string }) {
  return (
    <svg {...base} viewBox="0 0 80 60" className={className}>
      <path d="M4 26L76 4 52 54 36 38z" fill={color} {...line} />
      <path d="M76 4L36 38v18l9-11z" fill="#6fb4ff" {...line} />
    </svg>
  )
}
