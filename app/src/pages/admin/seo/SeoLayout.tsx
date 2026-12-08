import { NavLink, Outlet } from 'react-router-dom'

const tab = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-[44px] items-center rounded-full border px-4 text-sm font-medium ${isActive ? 'border-accent bg-accent/20 text-ink' : 'border-line text-muted hover:text-ink'}`

export default function SeoLayout() {
  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">SEO and website optimization</h1>
        <p className="text-muted">How Calming Corner appears in search results and when links are shared. Only public pages are ever listed; private areas are always kept out.</p>
      </header>
      <nav aria-label="SEO sections"><ul className="flex flex-wrap gap-2">
        <li><NavLink viewTransition to="/admin/seo" end className={tab}>Health</NavLink></li>
        <li><NavLink viewTransition to="/admin/seo/global" className={tab}>Global settings</NavLink></li>
        <li><NavLink viewTransition to="/admin/seo/pages" className={tab}>Page metadata</NavLink></li>
        <li><NavLink viewTransition to="/admin/seo/search-engines" className={tab}>Search engines</NavLink></li>
      </ul></nav>
      <Outlet />
    </div>
  )
}
