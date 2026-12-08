import { Link } from 'react-router-dom'
import { Bookmark, ChartLine, HeartHandshake, HeartPulse, MessageCircleHeart, PenLine, Settings, ShieldCheck, Timer, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Card } from '@/components/ui'
import Welcome, { welcomePending } from '@/features/auth/Welcome'
import { useAuth } from '@/features/auth/AuthContext'
import { useProfile } from '@/features/wellbeing/hooks'

const cards: { to: string; title: string; text: string; Icon: LucideIcon }[] = [
  { to: '/feeling', title: 'How are you feeling?', text: 'Pick what is closest and get a few places to start.', Icon: HeartPulse },
  { to: '/calm/rescue', title: 'Quick calm', text: 'A guided 2-minute reset.', Icon: Timer },
  { to: '/safe-plan', title: 'My safe plan', text: 'What helps, who to contact, where you feel safe.', Icon: ShieldCheck },
  { to: '/mood', title: 'Mood', text: 'Notice patterns over time. No scores or streaks.', Icon: ChartLine },
  { to: '/journal', title: 'Journal', text: 'A private place to write things down.', Icon: PenLine },
  { to: '/saved', title: 'Saved resources', text: 'Things you wanted to come back to.', Icon: Bookmark },
  { to: '/talk', title: 'Talk to someone', text: 'Find the right kind of human support.', Icon: MessageCircleHeart },
  { to: '/professional-help', title: 'Professional help', text: 'Psychologists, counsellors and services.', Icon: HeartHandshake },
  { to: '/settings', title: 'Settings', text: 'Your details, notifications, export and deletion.', Icon: Settings },
]

export default function Overview() {
  const { user } = useAuth(); const { data: profile } = useProfile()
  const name = profile?.display_name?.trim()
  const [welcome, setWelcome] = useState(welcomePending)
  return (
    <div className="space-y-6">
      {welcome && <Welcome onClose={() => setWelcome(false)} />}
      <header className="space-y-1">
        <h1 className="text-3xl font-semibold">{name ? `Welcome, ${name}` : 'Welcome'}</h1>
        <p className="text-muted">This space is private to you{user?.email ? ` (${user.email})` : ''}. Nothing here is shared with volunteers, staff or other apps.</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c, i) => (
          <li key={c.to} className={i === 0 ? 'lg:col-span-2' : ''}><Link viewTransition to={c.to} className="group block h-full"><Card interactive className={`flex h-full gap-4 !p-5 ${i === 0 ? 'items-center sm:!p-7' : 'flex-col'}`}>
            <span aria-hidden className={`grid shrink-0 place-items-center rounded-2xl ring-1 transition duration-300 ${i === 0 ? 'h-14 w-14 bg-accent/25 text-accent ring-accent/40' : 'h-10 w-10 bg-accent/15 text-accent ring-accent/25 group-hover:bg-accent/25'}`}><c.Icon size={i === 0 ? 26 : 20} strokeWidth={1.75} /></span>
            <span><h2 className={`font-display font-semibold ${i === 0 ? 'text-xl' : 'text-lg'}`}>{c.title}</h2><p className="mt-1 text-sm text-muted">{c.text}</p></span>
          </Card></Link></li>
        ))}
      </ul>
      <p className="text-sm text-muted">If you are in danger or may hurt yourself, <Link viewTransition className="underline text-ink" to="/get-help">get help now</Link>.</p>
    </div>
  )
}
