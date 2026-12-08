import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, EyeOff, HeartPulse, Timer } from 'lucide-react'
import { Button } from '@/components/ui'

export const WELCOME_KEY = 'cc-welcome'
export const markWelcome = () => { try { localStorage.setItem(WELCOME_KEY, '1') } catch { /* storage unavailable */ } }
export const welcomePending = () => { try { return localStorage.getItem(WELCOME_KEY) === '1' } catch { return false } }

const orb = { background: 'radial-gradient(circle at 30% 24%, rgb(255 255 255 / .55) 0, transparent 34%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 72%, rgb(var(--sky)))', boxShadow: '0 30px 60px -24px rgb(var(--glow) / .85)' }

/** Three short screens shown once after someone creates an account. Closing it, by any route, ends it for good. */
export default function Welcome({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const nav = useNavigate()
  const [i, setI] = useState(0)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal() }, [])
  const done = (to?: string) => { try { localStorage.removeItem(WELCOME_KEY) } catch { /* ignore */ } ref.current?.close(); onClose(); if (to) nav(to) }
  const steps = [
    { title: 'Welcome to your space', text: 'A quiet place to check in with yourself, at your own pace. There is nothing to complete and nothing to keep up.', visual: <div aria-hidden className="orb-breathe h-24 w-24 rounded-full" style={orb} /> },
    { title: 'Private by design', text: 'Your journal, mood check-ins and safe plan are private to you. Nothing here is shared with volunteers, staff or other apps.', visual: <span aria-hidden className="grid h-24 w-24 place-items-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/30"><EyeOff size={40} strokeWidth={1.5} /></span> },
    { title: 'Where would you like to start?', text: 'Pick whatever feels easiest right now. You can always come back to this later.', visual: <span aria-hidden className="grid h-24 w-24 place-items-center rounded-full bg-good/15 text-good ring-1 ring-good/30"><HeartPulse size={40} strokeWidth={1.5} /></span> },
  ]
  const s = steps[i]!
  return (
    <dialog ref={ref} aria-labelledby="wl-t" onCancel={e => { e.preventDefault(); done() }}
      className="modal w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-[1.75rem] p-0 text-ink">
      <div className="space-y-6 p-7 text-center sm:p-9">
        <div className="flex justify-center gap-1.5" aria-hidden>{steps.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all duration-500 ease-out ${k === i ? 'w-8 bg-accent' : 'w-1.5 bg-line-strong/60'}`} />)}</div>
        <div key={i} className="space-y-5 [animation:modal-in_.45s_var(--ease-out)_both]">
          <div className="flex justify-center">{s.visual}</div>
          <h2 id="wl-t" className="font-display text-2xl font-semibold">{s.title}</h2>
          <p className="text-muted">{s.text}</p>
        </div>
        {i < 2 ? (
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => done()}>Skip</Button>
            <Button onClick={() => setI(i + 1)} iconRight={<ArrowRight aria-hidden size={18} />}>Next</Button>
          </div>
        ) : (
          <div className="grid gap-2">
            <Button onClick={() => done('/feeling')} iconLeft={<HeartPulse aria-hidden size={18} />}>How are you feeling?</Button>
            <Button variant="secondary" onClick={() => done('/calm/rescue')} iconLeft={<Timer aria-hidden size={18} />}>Take a 2-minute reset</Button>
            <Button variant="ghost" onClick={() => done()}>Explore on my own</Button>
          </div>
        )}
      </div>
    </dialog>
  )
}
