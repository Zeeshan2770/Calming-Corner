import { useEffect, useRef } from 'react'
import { useReducedMotion } from '@/hooks/useReducedMotion'

/** Slow, layered background light. Transform-only animation, and a very gentle scroll parallax (off when motion is reduced). */
export default function Ambient() {
  const reduced = useReducedMotion()
  const layer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reduced) return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => { if (layer.current) layer.current.style.transform = `translate3d(0, ${-Math.min(window.scrollY, 1800) * 0.045}px, 0)` })
    }
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf); if (layer.current) layer.current.style.transform = '' }
  }, [reduced])
  return (
    <div aria-hidden className="ambient">
      <div ref={layer} className="ambient__layer">
        <span className="ambient__blob ambient__blob--a" /><span className="ambient__blob ambient__blob--b" /><span className="ambient__blob ambient__blob--c" />
      </div>
    </div>
  )
}
