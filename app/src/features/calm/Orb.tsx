import type { PhaseKey } from './engine'

export type OrbStyle = 'circle' | 'wave' | 'lotus'
export const ORB_STYLES: { value: OrbStyle; label: string }[] = [
  { value: 'circle', label: 'Circle' }, { value: 'wave', label: 'Wave' }, { value: 'lotus', label: 'Lotus' },
]
export const isOrbStyle = (v: unknown): v is OrbStyle => ORB_STYLES.some(o => o.value === v)

interface Props { style: OrbStyle; scale: number; phase: PhaseKey | 'idle'; seconds: number; running: boolean; reduced: boolean; className?: string; children?: React.ReactNode }

/**
 * The breathing visual. `scale` is the size the current phase is heading towards (0.55 to 1).
 * With reduced motion the shape stays still and the text and phase bar carry the guidance.
 */
export default function Orb({ style, scale, phase, seconds, running, reduced, className = '', children }: Props) {
  const s = reduced ? 0.8 : scale
  const tr = reduced ? 'none' : `transform ${running ? seconds : 0.4}s ease-in-out`
  const fill = Math.max(0, Math.min(1, (s - 0.55) / 0.45))   // 0 = empty, 1 = full
  return (
    <div aria-hidden data-testid="breath-circle" data-phase={phase} className={`grid place-items-center rounded-full ${className}`}>
      {style === 'circle' && <>
        <div className="absolute inset-0 rounded-full bg-glow/25 blur-2xl" style={{ transform: `scale(${s * 1.18})`, transition: tr }} />
        <div className="absolute inset-0 rounded-full border border-accent/40" style={{ transform: `scale(${s * 1.08})`, transition: tr }} />
        <div className="absolute inset-0 rounded-full border-2 border-accent shadow-[inset_0_0_40px_rgb(var(--glow)/0.35),0_0_60px_-10px_rgb(var(--glow)/0.55)]" style={{ transform: `scale(${s})`, transition: tr, background: 'radial-gradient(circle at 34% 28%, rgb(255 255 255 / .28), rgb(var(--violet) / .42) 48%, rgb(var(--indigo) / .3) 100%)' }} />
      </>}
      {style === 'wave' && (
        <div className="absolute inset-0 overflow-hidden rounded-full border-2 border-accent bg-surface-2/40 shadow-[0_0_60px_-10px_rgb(var(--glow)/0.5)]">
          <div className="absolute inset-x-[-10%] top-0 h-full rounded-t-[45%] bg-accent/30" style={{ transform: `translateY(${82 - 68 * fill}%)`, transition: tr }} />
        </div>
      )}
      {style === 'lotus' && (
        <div className="absolute inset-0" style={{ transform: `scale(${s})`, transition: tr }}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="absolute left-1/2 top-0 h-1/2 w-[26%] -ml-[13%] origin-bottom rounded-full border border-accent bg-accent/20 backdrop-blur-[2px]" style={{ transform: `rotate(${i * 45}deg)` }} />
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
