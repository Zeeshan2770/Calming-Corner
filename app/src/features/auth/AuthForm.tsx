import { useState, type CSSProperties } from 'react'
import { Eye, EyeOff, ShieldCheck, Sparkles, UserRoundX } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert, Button, Input, spotlight } from '@/components/ui'
import { LogoMark } from '@/components/Brand'
import { useOnline } from '@/features/pwa/register'
import { markWelcome } from './Welcome'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'

const schema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(10, 'Use at least 10 characters.').max(128),
})
type Values = z.infer<typeof schema>

export default function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const nav = useNavigate()
  const loc = useLocation() as { state?: { from?: string } }
  const [msg, setMsg] = useState<{ tone: 'danger' | 'good'; text: string } | null>(null)
  const [show, setShow] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) })
  const pw = watch('password') ?? ''
  const score = [pw.length >= 10, pw.length >= 14, /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length

  const onSubmit = async (v: Values) => {
    setMsg(null)
    if (!supabase) return setMsg({ tone: 'danger', text: 'Accounts are not available right now.' })
    if (mode === 'sign-up') {
      const { data, error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { emailRedirectTo: window.location.origin } })
      if (error) return setMsg({ tone: 'danger', text: "We couldn't create the account. Please check your details and try again." })
      markWelcome()
      if (!data.session) return setMsg({ tone: 'good', text: 'Check your email to confirm your account, then sign in.' })
      nav('/dashboard')
    } else {
      const { error } = await supabase.auth.signInWithPassword(v)
      if (error) return setMsg({ tone: 'danger', text: 'That email or password did not work.' })
      nav(loc.state?.from ?? '/dashboard')
    }
  }

  const online = useOnline()
  const signUp = mode === 'sign-up'
  const d = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties
  const strength = ['Too short', 'Okay', 'Good', 'Strong', 'Very strong'][pw.length ? Math.max(score, pw.length < 10 ? 0 : 1) : 0]
  return (
    <div className="mx-auto grid max-w-5xl items-stretch gap-6 pt-2 md:pt-6 lg:grid-cols-[1fr_1.05fr]">
      <aside aria-hidden={false} className="glass glass-deep rise relative hidden overflow-hidden rounded-[1.75rem] p-10 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -end-10 top-10 h-56 w-56"><div className="orb-breathe h-full w-full rounded-full" style={{ background: 'radial-gradient(circle at 30% 24%, rgb(255 255 255 / .5) 0, transparent 34%), radial-gradient(circle at 42% 42%, rgb(var(--violet)), rgb(var(--indigo)) 72%, rgb(var(--sky)))', boxShadow: '0 50px 100px -30px rgb(var(--glow) / .8)' }} /></div>
          <svg viewBox="0 0 100 100" className="ring-turn absolute -end-28 -top-6 h-[22rem] w-[22rem]"><circle cx="50" cy="50" r="47" fill="none" strokeWidth=".3" strokeDasharray=".5 2.5" style={{ stroke: 'rgb(var(--accent) / .6)' }} /></svg>
          <div className="glass glass-medium float-b absolute end-36 top-44 h-20 w-20 rounded-full" />
        </div>
        <LogoMark size={48} className="relative" />
        <div className="relative space-y-5">
          <h2 className="font-display text-3xl font-semibold leading-tight">{signUp ? 'A private space, just for you.' : 'Good to see you again.'}</h2>
          <ul className="space-y-3 text-muted">
            <li className="flex items-center gap-3"><ShieldCheck aria-hidden size={18} className="text-accent" />Your journal and mood stay private to you.</li>
            <li className="flex items-center gap-3"><UserRoundX aria-hidden size={18} className="text-accent" />No account is needed for calm tools or urgent help.</li>
            <li className="flex items-center gap-3"><Sparkles aria-hidden size={18} className="text-accent" />Nothing is scored or tracked.</li>
          </ul>
        </div>
      </aside>

      <div className="space-y-5 lg:py-4">
        <div className="rise space-y-3" style={d(60)}>
          <LogoMark size={44} className="lg:hidden" />
          <h1 className="text-[clamp(1.9rem,4vw,2.5rem)] font-semibold">{signUp ? 'Create an account' : 'Welcome back'}</h1>
          <p className="text-muted">An account is optional. Calm tools and urgent help never require one.</p>
        </div>
        {!isSupabaseConfigured && <Alert tone="warn" title="Accounts are not connected yet">The site owner needs to add the Supabase settings.</Alert>}
        <div onPointerMove={spotlight} className="glass glass-medium glass-spot rise rounded-card p-6 sm:p-8" style={d(160)}>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Input label="Email" type="email" autoComplete="email" {...register('email')} error={errors.email?.message} />
            <div className="space-y-1">
              <Input label="Password" type={show ? 'text' : 'password'} autoComplete={signUp ? 'new-password' : 'current-password'} {...register('password')} error={errors.password?.message} hint={signUp ? 'At least 10 characters.' : undefined} />
              <button type="button" aria-pressed={show} onClick={() => setShow(v => !v)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-sm text-muted transition duration-200 hover:text-ink">
                {show ? <EyeOff aria-hidden size={16} /> : <Eye aria-hidden size={16} />}{show ? 'Hide password' : 'Show password'}
              </button>
            </div>
            {signUp && pw.length > 0 && (
              <div className="pop space-y-1.5" aria-live="polite">
                <div aria-hidden className="grid grid-cols-4 gap-1.5">{[1, 2, 3, 4].map(i => <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ease-out ${score >= i && pw.length >= 10 ? (score >= 3 ? 'bg-good' : 'bg-accent') : 'bg-surface-2'}`} />)}</div>
                <p className="text-sm text-muted">Password strength: {strength}</p>
              </div>
            )}
            {msg && <div key={msg.text} className={msg.tone === 'danger' ? 'shake' : 'pop'}><Alert tone={msg.tone}>{msg.text}</Alert></div>}
            {!online && <Alert tone="warn">You're offline. Signing in needs an internet connection.</Alert>}
            <Button type="submit" loading={isSubmitting} disabled={!isSupabaseConfigured || !online} className="w-full">{isSubmitting ? 'Please wait…' : signUp ? 'Create account' : 'Sign in'}</Button>
          </form>
        </div>
        <p className="rise text-sm text-muted" style={d(260)}>{signUp ? <>Already have an account? <Link viewTransition className="inline-block py-2.5 text-ink underline" to="/sign-in">Sign in</Link></> : <>New here? <Link viewTransition className="inline-block py-2.5 text-ink underline" to="/sign-up">Create an account</Link></>}</p>
      </div>
    </div>
  )
}
