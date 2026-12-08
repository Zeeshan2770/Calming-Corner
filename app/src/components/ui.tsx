import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type InputHTMLAttributes, type PointerEvent, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { useI18n } from '@/i18n'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { AlertCircle, Check, CheckCircle2, CircleHelp, Clock, Info, Loader2, OctagonAlert, TriangleAlert, X } from 'lucide-react'

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost' | 'support' | 'quiet' | 'danger'
type Size = 'md' | 'sm'
const variants: Record<Variant, string> = {
  primary: 'btn-primary', secondary: 'btn-secondary', ghost: 'btn-ghost', support: 'btn-support', quiet: 'btn-quiet', danger: 'btn-danger',
}
// Labels may wrap (long text, Urdu, large-text mode must never overflow a phone). Compact single-line controls such as
// the header buttons opt in to `whitespace-nowrap` where they live.
const base = 'btn inline-flex items-center justify-center gap-2 min-h-[44px] rounded-full font-semibold leading-tight text-center disabled:opacity-50 disabled:cursor-not-allowed'
const sizes: Record<Size, string> = { md: 'px-5 py-3', sm: 'px-4 py-2 text-sm' }

type ButtonExtras = { variant?: Variant; size?: Size; loading?: boolean; iconLeft?: ReactNode; iconRight?: ReactNode }

/** Calm spinner. The text label stays visible, and the live status is announced once. */
function Spinner() { return <Loader2 aria-hidden size={18} className="animate-spin motion-reduce:animate-none" /> }

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & ButtonExtras>(
  ({ variant = 'primary', size = 'md', loading, iconLeft, iconRight, className, disabled, children, ...p }, ref) => {
    const { t } = useI18n()
    return (
    <button ref={ref} className={cx(base, sizes[size], variants[variant], className)} disabled={disabled || loading} aria-busy={loading || undefined} {...p}>
      {loading ? <Spinner /> : iconLeft}{children}{!loading && iconRight}
      {loading && <span className="sr-only" role="status">{t('common.loading')}</span>}
    </button>
  )},
)
Button.displayName = 'Button'

export function ButtonLink({ variant = 'primary', size = 'md', iconLeft, iconRight, className, children, ...p }: Omit<LinkProps, 'children'> & ButtonExtras & { children?: ReactNode }) {
  return <Link viewTransition className={cx(base, sizes[size], variants[variant], className)} {...p}>{iconLeft}{children}{iconRight}</Link>
}

type GlassLevel = 'light' | 'medium' | 'deep'
const LEVEL: Record<GlassLevel, string> = { light: 'glass-light', medium: 'glass-medium', deep: 'glass-deep' }

/** Moves the soft spotlight on an interactive glass surface. Writes CSS variables directly, so it never re-renders. */
export function spotlight(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/** The standard content surface. `glass` picks the depth; `interactive` adds the lift and pointer spotlight. */
export function Card({ children, className, interactive, glass = 'light', style }: { children: ReactNode; className?: string; interactive?: boolean; glass?: GlassLevel; style?: CSSProperties }) {
  return (
    <div style={style} onPointerMove={interactive ? spotlight : undefined}
      className={cx('glass rounded-card p-6', LEVEL[interactive && glass === 'light' ? 'medium' : glass], interactive && 'glass-lift', className)}>{children}</div>
  )
}

/** Fades and lifts its children in as they approach the viewport. Content is visible straight away when motion is reduced,
 *  when the browser cannot observe scrolling, and for anything already on screen at load, so nothing is ever withheld. */
export function Reveal({ children, className, delay = 0, as: Tag = 'div', ...aria }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'section' | 'li' | 'ul'; 'aria-labelledby'?: string; 'aria-label'?: string }) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const canObserve = typeof IntersectionObserver !== 'undefined'
  const [seen, setSeen] = useState(!canObserve)
  useEffect(() => {
    const el = ref.current
    if (seen || !el) return
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  const Comp = Tag as 'div'
  return <Comp {...aria} ref={ref as never} data-in={reduced || seen} style={{ '--d': `${delay}ms` } as CSSProperties} className={cx('reveal', className)}>{children}</Comp>
}

/** Heading block used at the top of sections: one title, one optional sentence. */
export function SectionHeading({ id, title, children, className }: { id?: string; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx('space-y-2 max-w-2xl', className)}>
      <h2 id={id} className="font-display text-[clamp(1.5rem,2.6vw,2.125rem)] font-semibold leading-tight">{title}</h2>
      {children && <p className="text-muted text-lg measure">{children}</p>}
    </div>
  )
}

const BADGE_ICONS: Record<string, ReactNode> = {
  '✓': <Check aria-hidden size={14} />, '?': <CircleHelp aria-hidden size={14} />, '◷': <Clock aria-hidden size={14} />,
}
export function Badge({ tone = 'neutral', icon, children }: { tone?: 'neutral' | 'good' | 'warn'; icon?: string; children: ReactNode }) {
  const t = { neutral: 'text-muted border-line-strong/60 bg-surface-2/50', good: 'text-good border-good/50 bg-good/10', warn: 'text-warn border-warn/50 bg-warn/10' }[tone]
  return <span className={cx('inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border', t)}>{icon && (BADGE_ICONS[icon] ?? <span aria-hidden>{icon}</span>)}{children}</span>
}

export function Alert({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'danger' | 'good'; title?: string; children: ReactNode }) {
  const m = {
    info: [<Info aria-hidden size={20} />, 'border-accent bg-accent/10', 'text-accent'],
    warn: [<TriangleAlert aria-hidden size={20} />, 'border-warn bg-warn/10', 'text-warn'],
    danger: [<OctagonAlert aria-hidden size={20} />, 'border-danger bg-danger/10', 'text-danger'],
    good: [<CheckCircle2 aria-hidden size={20} />, 'border-good bg-good/10', 'text-good'],
  }[tone]
  // [&_a] gives inline links in alert text a comfortable tap height.
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cx('glass glass-light flex gap-3 rounded-2xl !border-s-4 p-4 [&_a]:inline-block [&_a]:py-2.5', m[1] as string)}>
      <span className={cx('mt-0.5 shrink-0', m[2] as string)}>{m[0]}</span>
      <div>{title && <p className="font-semibold">{title}</p>}<div className="text-muted">{children}</div></div>
    </div>
  )
}

const fieldCls = 'field px-4'
function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} className="flex items-start gap-1.5 text-sm text-danger"><AlertCircle aria-hidden size={16} className="mt-0.5 shrink-0" /><span>{children}</span></p>
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }>(
  ({ label, error, hint, id, className, ...p }, ref) => {
    const fid = id ?? `f-${label.replace(/\W+/g, '-').toLowerCase()}`
    return (
      <div className="space-y-1.5">
        <label htmlFor={fid} className="block text-sm font-medium text-ink">{label}</label>
        <input ref={ref} id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-e` : hint ? `${fid}-h` : undefined}
          className={cx(fieldCls, 'min-h-[44px] py-2.5', error && 'border-danger', className)} {...p} />
        {hint && !error && <p id={`${fid}-h`} className="text-sm text-muted">{hint}</p>}
        {error && <FieldError id={`${fid}-e`}>{error}</FieldError>}
      </div>
    )
  },
)
Input.displayName = 'Input'

/** Placeholder block for content that is loading. Dimensions are set by the caller so the layout does not jump. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx('skeleton rounded-xl', className)} />
}

export function LoadingState({ label }: { label?: string }) {
  const { t } = useI18n()
  return (
    <div role="status" className="py-14 space-y-6">
      <div aria-hidden className="calm-loader mx-auto" />
      <div className="space-y-3 max-w-sm mx-auto" aria-hidden><Skeleton className="h-4 w-2/3 mx-auto" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-5/6 mx-auto" /></div>
      <p className="text-center text-muted">{label ?? t('common.loading')}</p>
    </div>
  )
}

export function EmptyState({ title, children, action, icon }: { title: string; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="glass glass-light mx-auto max-w-xl rounded-card px-6 py-12 text-center space-y-3">
      <div aria-hidden className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/30">
        <span className="absolute inset-0 rounded-full bg-accent/10 blur-md" />
        <span className="relative">{icon ?? <span className="block h-3 w-3 rounded-full bg-accent/80" />}</span>
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      {children && <p className="text-muted max-w-md mx-auto">{children}</p>}
      {action}
    </div>
  )
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }>(
  ({ label, hint, error, id, className, value, maxLength, ...p }, ref) => {
    const fid = id ?? `t-${label.replace(/\W+/g, '-').toLowerCase()}`
    const len = typeof value === 'string' ? value.length : undefined
    return (
      <div className="space-y-1.5">
        <label htmlFor={fid} className="block text-sm font-medium text-ink">{label}</label>
        <textarea ref={ref} id={fid} value={value} maxLength={maxLength} rows={4} aria-invalid={!!error}
          aria-describedby={error ? `${fid}-e` : hint ? `${fid}-h` : undefined}
          className={cx(fieldCls, 'py-3 leading-relaxed', error && 'border-danger', className)} {...p} />
        <div className="flex justify-between gap-3 text-sm">
          <span id={`${fid}-h`} className="text-muted">{hint}</span>
          {len !== undefined && maxLength && <span className="text-muted tabular-nums">{len}/{maxLength}</span>}
        </div>
        {error && <FieldError id={`${fid}-e`}>{error}</FieldError>}
      </div>
    )
  },
)
Textarea.displayName = 'Textarea'

export function Chip({ pressed, onClick, children, disabled }: { pressed: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" aria-pressed={pressed} disabled={disabled} onClick={onClick}
      className={cx('min-h-[44px] px-4 rounded-full border transition duration-300 ease-out inline-flex items-center gap-1.5 disabled:opacity-40 active:scale-[0.97]', pressed ? 'btn-primary border-transparent font-semibold' : 'glass glass-light !shadow-none border-line-strong/60 text-ink hover:border-accent/60')}>
      {pressed && <Check aria-hidden size={16} className="shrink-0" />}{children}
    </button>
  )
}

/** Accessible modal on the native <dialog> element (focus trap + Esc handled by the browser). */
export function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onCancel, busy, danger, confirmDisabled }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void
  busy?: boolean; danger?: boolean; confirmDisabled?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null), tid = useId()
  useEffect(() => {
    const d = ref.current; if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onCancel() }} aria-labelledby={tid}
      className="modal text-ink rounded-card p-0 w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-hidden">
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
      {/* Title and buttons stay visible; only the body scrolls, so the actions are never pushed off a short screen. */}
      <h2 id={tid} className="text-xl font-semibold px-6 pt-6 pb-3">{title}</h2>
      <div className="text-muted space-y-3 overflow-y-auto px-6 pb-2">{children}</div>
      <div className="flex flex-wrap justify-end gap-3 border-t border-line/70 px-6 py-4 max-sm:[&>*]:flex-1">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="button" variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={confirmDisabled} loading={busy}>{busy ? 'Please wait…' : confirmLabel}</Button>
      </div>
      </div>
    </dialog>
  )
}

/** Toggle chips. Selected state is shown with a check mark AND aria-pressed, never colour alone. */
export function Chips({ options, value, onChange, label, single }: {
  options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; label: string; single?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(o => {
        const on = value.includes(o.value)
        return (
          <button key={o.value} type="button" aria-pressed={on}
            onClick={() => onChange(single ? (on ? [] : [o.value]) : on ? value.filter(v => v !== o.value) : [...value, o.value])}
            className={cx('min-h-[44px] px-4 rounded-full border text-sm font-medium transition duration-300 ease-out inline-flex items-center gap-1.5 active:scale-[0.97]', on ? 'border-accent bg-accent/20 text-ink shadow-[0_0_0_3px_rgb(var(--accent)/0.12)]' : 'border-line-strong/60 bg-surface-2/40 text-muted hover:text-ink hover:border-accent/50')}>
            {on && <Check aria-hidden size={16} className="shrink-0" />}{o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Add / remove free-text items (used by the safe plan). */
export function ListEditor({ label, hint, items, onChange, placeholder, max = 30 }: {
  label: string; hint?: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number
}) {
  const [draft, setDraft] = useState('')
  const id = `le-${label.replace(/\W+/g, '-').toLowerCase()}`
  const add = () => { const t = draft.trim(); if (!t || items.length >= max || items.some(i => i.toLowerCase() === t.toLowerCase())) return; onChange([...items, t.slice(0, 120)]); setDraft('') }
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">{label}</label>
      {hint && <p className="text-sm text-muted">{hint}</p>}
      <ul className="space-y-2">
        {items.map(i => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-line/70 bg-surface-2/60 px-4 py-2">
            <span className="break-words min-w-0">{i}</span>
            <button type="button" onClick={() => onChange(items.filter(x => x !== i))} aria-label={`Remove ${i}`} className="min-h-[44px] min-w-[44px] inline-grid place-items-center text-muted hover:text-ink"><X aria-hidden size={18} /></button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input id={id} value={draft} maxLength={120} placeholder={placeholder} onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} className="field flex-1 min-w-0 min-h-[44px] px-4" />
        <Button type="button" variant="secondary" onClick={add} disabled={!draft.trim() || items.length >= max}>Add</Button>
      </div>
    </div>
  )
}
