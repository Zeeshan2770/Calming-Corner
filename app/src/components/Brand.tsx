import { useId } from 'react'

/** Calming Corner mark: a soft orb resting in the corner of a rounded square. Drawn with theme tokens, so it follows light and dark. */
export function LogoMark({ size = 34, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden focusable="false" className={className}>
      <defs>
        <linearGradient id={`${id}-t`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'rgb(var(--indigo) / .55)' }} />
          <stop offset="1" style={{ stopColor: 'rgb(var(--violet) / .25)' }} />
        </linearGradient>
        <radialGradient id={`${id}-o`} cx=".36" cy=".3" r=".8">
          <stop offset="0" style={{ stopColor: 'rgb(var(--accent))' }} />
          <stop offset=".6" style={{ stopColor: 'rgb(var(--violet) / .95)' }} />
          <stop offset="1" style={{ stopColor: 'rgb(var(--sky) / .9)' }} />
        </radialGradient>
      </defs>
      <rect x=".75" y=".75" width="38.5" height="38.5" rx="12" fill={`url(#${id}-t)`} style={{ stroke: 'rgb(var(--glass-edge) / .35)' }} strokeWidth="1.2" />
      <path d="M8 31.5V16a8 8 0 0 1 8-8h15.5" fill="none" strokeWidth="1.6" strokeLinecap="round" style={{ stroke: 'rgb(var(--ink) / .5)' }} />
      <circle cx="22.5" cy="22.5" r="8.5" fill={`url(#${id}-o)`} />
      <ellipse cx="19.6" cy="19.2" rx="3.2" ry="2" fill="#fff" opacity=".38" transform="rotate(-32 19.6 19.2)" />
    </svg>
  )
}

/** Logo + wordmark. Below 420px only the mark shows; the name stays available to screen readers. */
export function Wordmark({ className = '', always }: { className?: string; always?: boolean }) {
  return (
    <span dir="ltr" lang="en" className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`font-display text-[1.05rem] font-semibold tracking-[-0.02em] ${always ? '' : 'max-[419px]:sr-only'}`}>Calming Corner</span>
    </span>
  )
}
