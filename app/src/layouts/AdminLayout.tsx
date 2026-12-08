import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { ADMIN_GROUPS, ALL_ADMIN_LINKS } from '@/features/admin/nav'

const item = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-[44px] items-center rounded-xl px-3 text-sm transition duration-200 ${isActive ? 'bg-accent/15 font-semibold text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.35)]' : 'text-muted hover:bg-accent/10 hover:text-ink'}`

function Groups({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="space-y-5">
      <NavLink viewTransition to="/admin" end className={item} onClick={onNavigate}>Overview</NavLink>
      {ADMIN_GROUPS.map(g => (
        <div key={g.id} role="group" aria-labelledby={`ag-${g.id}`}>
          <p id={`ag-${g.id}`} className="px-3 pb-1 text-xs font-semibold tracking-wide text-muted">{g.title}</p>
          <ul>{g.links.map(l => <li key={l.to}><NavLink viewTransition to={l.to} className={item} onClick={onNavigate}>{l.label}</NavLink></li>)}</ul>
        </div>
      ))}
    </div>
  )
}

/** Admin shell: a sidebar from laptop width, and a "Sections" menu on phones and tablets. */
export default function AdminLayout() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])
  const current = pathname === '/admin' ? 'Overview' : ALL_ADMIN_LINKS.filter(l => pathname === l.to || pathname.startsWith(`${l.to}/`)).sort((a, b) => b.to.length - a.to.length)[0]?.label ?? 'Admin'
  return (
    // The admin screens are English only. Marking them as an English, left-to-right area keeps punctuation and layout correct
    // when the visitor-facing site is switched to Urdu (fields that hold Urdu text set dir="rtl" themselves).
    <div dir="ltr" lang="en" className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3">
          <Link viewTransition to="/admin" className="inline-flex min-h-[44px] items-center font-display text-2xl font-semibold">Admin<span className="sr-only"> home</span></Link>
        </div>
        <div className="lg:hidden">
          <button type="button" aria-expanded={open} aria-controls="admin-sections" onClick={() => setOpen(o => !o)}
            className="glass glass-light flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-4 text-start font-medium transition duration-200 hover:!border-accent/50">
            <span><span className="text-muted">Section: </span>{current}</span><ChevronDown aria-hidden size={18} className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
          <nav id="admin-sections" aria-label="Admin sections" hidden={!open} className="glass glass-medium mt-2 max-h-[60vh] overflow-y-auto rounded-2xl p-2"><Groups onNavigate={() => setOpen(false)} /></nav>
        </div>
        <nav aria-label="Admin sections" className="hidden lg:block"><Groups /></nav>
      </aside>
      <div className="mt-6 min-w-0 lg:mt-0"><Outlet /></div>
    </div>
  )
}
