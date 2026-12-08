import { useRef, type KeyboardEvent, type PointerEvent } from 'react'

/** A draggable orb for choosing mood from 1 to 5. It mirrors the button choices below it, and works with arrow keys too.
 *  The orb grows, brightens and warms as the mood rises, so the choice is felt as well as read. */
export default function MoodOrb({ value, onChange, labels }: { value: number; onChange: (n: number) => void; labels: readonly string[] }) {
  const track = useRef<HTMLDivElement>(null)
  const set = (n: number) => onChange(Math.min(5, Math.max(1, n)))
  const fromX = (x: number) => {
    const r = track.current?.getBoundingClientRect(); if (!r) return
    set(Math.round(((x - r.left) / r.width) * 4) + 1)
  }
  const down = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); fromX(e.clientX) }
  const move = (e: PointerEvent<HTMLDivElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) fromX(e.clientX) }
  const key = (e: KeyboardEvent) => {
    const v = value || 3
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(v + 1) }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(v - 1) }
    else if (e.key === 'Home') { e.preventDefault(); set(1) } else if (e.key === 'End') { e.preventDefault(); set(5) }
  }
  const v = value || 3, pos = ((v - 1) / 4) * 100, k = (v - 1) / 4
  const size = 52 + k * 28
  return (
    <div className="select-none space-y-3">
      <div ref={track} onPointerDown={down} onPointerMove={move} className="relative mx-auto h-24 w-full max-w-md cursor-grab touch-none active:cursor-grabbing" >
        <div aria-hidden className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-2" />
        <div aria-hidden className="absolute start-3 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-gradient-to-r from-sky to-accent transition-[width] duration-500 ease-out" style={{ width: value ? `calc((100% - 1.5rem) * ${k})` : 0 }} />
        {[0, 1, 2, 3, 4].map(i => <span key={i} aria-hidden className={`absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300 ${value && i + 1 <= value ? 'bg-accent' : 'bg-line-strong/60'}`} style={{ left: `calc(0.75rem + (100% - 1.5rem) * ${i / 4})` }} />)}
        <div role="slider" tabIndex={0} aria-label="Mood from 1 to 5" aria-valuemin={1} aria-valuemax={5} aria-valuenow={v}
          aria-valuetext={value ? `${value}, ${labels[value]}` : 'Not chosen yet'} onKeyDown={key}
          className={`absolute top-1/2 rounded-full transition-[left,width,height,opacity,box-shadow] duration-500 ease-out ${value ? 'opacity-100' : 'opacity-60'}`}
          style={{
            left: `calc(0.75rem + (100% - 1.5rem) * ${pos / 100})`, width: size, height: size, transform: 'translate(-50%, -50%)',
            background: `radial-gradient(circle at 32% 26%, rgb(255 255 255 / .55) 0, transparent 34%), radial-gradient(circle at 42% 42%, color-mix(in srgb, rgb(var(--sky)) ${100 - k * 100}%, rgb(var(--accent))), rgb(var(--indigo)) 100%)`,
            boxShadow: `0 ${6 + k * 10}px ${24 + k * 36}px -6px rgb(var(--glow) / ${0.35 + k * 0.5}), inset 0 -8px 18px rgb(var(--indigo) / .5)`,
          }} />
      </div>
      <p aria-hidden className="text-center font-display text-lg font-semibold">{value ? labels[value] : <span className="font-normal text-muted">Drag the orb, or use the buttons</span>}</p>
    </div>
  )
}
