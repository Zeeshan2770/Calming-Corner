import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/dashboard', label: 'Overview', end: true }, { to: '/mood', label: 'Mood' }, { to: '/journal', label: 'Journal' },
  { to: '/safe-plan', label: 'Safe plan' }, { to: '/trusted-contacts', label: 'Trusted contacts' }, { to: '/referrals', label: 'Requests' }, { to: '/saved', label: 'Saved' }, { to: '/settings', label: 'Settings' },
]

/** Signed-in area: a calm sub-navigation. Wrapped in RequireAuth by the router. */
export default function MyAreaLayout() {
  return (
    <div className="space-y-6">
      <nav aria-label="Your space">
        {/* Wraps onto a second row instead of scrolling sideways, so every section stays visible and reachable. */}
        <ul className="glass glass-light flex flex-wrap gap-1 rounded-[1.25rem] p-1.5">
          {tabs.map(t => (
            <li key={t.to}>
              <NavLink viewTransition to={t.to} end={t.end} className={({ isActive }) => `inline-flex items-center min-h-[44px] px-4 rounded-full text-sm font-medium transition duration-300 ${isActive ? 'bg-accent/20 text-ink shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.45),0_0_20px_-8px_rgb(var(--glow)/0.7)]' : 'text-muted hover:text-ink hover:bg-accent/10'}`}>{t.label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  )
}
