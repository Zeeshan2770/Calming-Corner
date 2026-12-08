import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, BookOpen, ChevronDown, House, LifeBuoy, Menu, MessageCircleHeart, Wind, X } from 'lucide-react'
import { useHasRole, useIsAdmin } from '@/features/admin/RequireRole'
import { useAuth } from '@/features/auth/AuthContext'
import { usePreferences, type Theme } from '@/hooks/usePreferences'
import { ButtonLink } from '@/components/ui'
import Ambient from '@/components/Ambient'
import { Wordmark } from '@/components/Brand'
import { CreditBox } from '@/components/CreditBox'
import { QuickExitButton, useDoubleEscape } from '@/features/privacy/QuickExit'
import QuickExitNotice from '@/features/privacy/QuickExitNotice'
import PwaStatus from '@/features/pwa/PwaStatus'
import { usePrivacyScreen } from '@/features/privacy/usePrivacyScreen'
import { corePages } from '@/features/pages/logic'
import { fetchPageList } from '@/services/cmsPages'
import { isSupabaseConfigured } from '@/lib/supabase'
import { useI18n } from '@/i18n'
import type { Key } from '@/i18n/en'
import { SeoProvider } from '@/features/seo/SeoManager'

type L = { to: string; label: string; k?: Key }
const primaryLinks: L[] = [
  { to: '/calm', label: 'Calm Center', k: 'nav.calm' },
  { to: '/learn', label: 'Learn', k: 'nav.learn' },
  { to: '/talk', label: 'Talk to Someone', k: 'nav.talk' },
  { to: '/professional-help', label: 'Professional Help', k: 'nav.professional' },
]
const secondaryLinks: L[] = [
  { to: '/resources', label: 'Resources', k: 'nav.resources' },
  { to: '/search', label: 'Search', k: 'nav.search' },
  { to: '/about', label: 'About', k: 'nav.about' },
]
const bottomLinks = [
  { to: '/', k: 'bottom.home' as Key, Icon: House, end: true },
  { to: '/calm', k: 'bottom.calm' as Key, Icon: Wind },
  { to: '/talk', k: 'bottom.talk' as Key, Icon: MessageCircleHeart },
  { to: '/learn', k: 'bottom.learn' as Key, Icon: BookOpen },
  { to: '/get-help', k: 'bottom.help' as Key, Icon: LifeBuoy },
]

const optCls = 'min-h-[44px] px-4 rounded-full border border-line-strong/60 text-ink text-sm transition duration-200 hover:border-accent/60 hover:bg-accent/10 aria-pressed:border-accent aria-pressed:bg-accent/20 aria-pressed:font-semibold'
const footLink = 'group inline-flex min-h-[44px] items-center gap-1 text-muted transition-colors duration-200 hover:text-ink'
const THEMES: { value: Theme; k: Key }[] = [{ value: 'system', k: 'theme.auto' }, { value: 'dark', k: 'theme.dark' }, { value: 'light', k: 'theme.light' }]
const navCls = ({ isActive }: { isActive: boolean }) =>
  `relative z-10 px-3 py-2 rounded-full min-h-[44px] inline-flex items-center text-sm font-medium transition-colors duration-300 ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`
const sheetCls = ({ isActive }: { isActive: boolean }) =>
  `px-4 py-3 rounded-xl min-h-[48px] flex items-center font-medium transition-colors duration-200 ${isActive ? 'bg-accent/15 text-ink' : 'text-muted hover:text-ink hover:bg-accent/10'}`

/** Sliding pill behind the active top-level link. Measured from the real link, so it follows any language, font size or width. */
function useNavIndicator(pathname: string) {
  const nav = useRef<HTMLElement>(null)
  const [box, setBox] = useState<{ x: number; w: number } | null>(null)
  const [ready, setReady] = useState(false)
  useLayoutEffect(() => {
    const el = nav.current
    if (!el) return
    const measure = () => {
      const a = el.querySelector<HTMLElement>(':scope > a[aria-current="page"]')
      setBox(a && a.offsetParent ? { x: a.offsetLeft, w: a.offsetWidth } : null)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure).catch(() => {})
    const raf = requestAnimationFrame(() => setReady(true))
    return () => { ro.disconnect(); cancelAnimationFrame(raf) }
  }, [pathname])
  return { nav, box, ready }
}

/** "More" disclosure menu. Closes on Escape (focus returns to the button), on outside click, on tabbing away and on navigation.
 *  The links stay in the page, hidden while closed, so they are never exposed to assistive technology until opened. */
function MoreMenu({ links }: { links: L[] }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const { t } = useI18n()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    const down = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', key); document.addEventListener('mousedown', down)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('mousedown', down) }
  }, [open])
  return (
    <div ref={wrap} className="relative" onBlur={e => { if (!wrap.current?.contains(e.relatedTarget as Node | null)) setOpen(false) }}>
      <button ref={btn} type="button" aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen(o => !o)}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium text-muted transition-colors duration-300 hover:text-ink">
        {t('nav.more')} <ChevronDown aria-hidden size={16} className={`transition-transform duration-300 ease-out ${open ? 'rotate-180' : ''}`} />
      </button>
      <ul id="more-menu" hidden={!open} className="absolute end-0 top-full z-50 mt-3 min-w-[14rem] space-y-0.5 rounded-2xl border border-line-strong/40 bg-surface/95 p-2 shadow-float [animation:modal-in_.25s_var(--ease-out)_both]">
        {links.map(l => <li key={l.to}><NavLink viewTransition to={l.to} className={sheetCls}>{l.k ? t(l.k) : l.label}</NavLink></li>)}
      </ul>
    </div>
  )
}

function BottomNav() {
  const { t } = useI18n()
  return (
    <nav aria-label={t('nav.quick')} className="bottom-nav fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 md:hidden">
      <ul className="glass glass-deep grid grid-cols-5 rounded-[1.5rem] p-1.5">
        {bottomLinks.map(({ to, k, Icon, end }) => (
          <li key={to}>
            <NavLink viewTransition to={to} end={end} className={({ isActive }) => `group flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[11px] leading-tight transition-colors duration-300 ${isActive ? 'font-semibold text-ink' : 'text-muted'}`}>
              {({ isActive }) => <>
                <span aria-hidden className={`grid h-7 w-12 place-items-center rounded-full transition-all duration-300 ease-out ${isActive ? 'bg-accent/25 shadow-[0_0_18px_-4px_rgb(var(--glow)/0.7)]' : 'group-active:bg-accent/10'}`}>
                  <Icon size={20} className={`transition-transform duration-300 ease-out ${isActive ? 'text-accent -translate-y-px' : ''}`} />
                </span>{t(k)}
              </>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default function AppLayout() {
  const { user, signOut } = useAuth()
  const isAdmin = useIsAdmin(), isSup = useHasRole('supervisor'), isVol = useHasRole('volunteer'), isSafe = useHasRole('safeguarding_admin'), isPro = useHasRole('professional')
  const roleLinks: L[] = [...(isVol ? [{ to: '/volunteer/queue', label: 'Queue' }] : []), ...(isPro ? [{ to: '/pro', label: 'My profile' }] : []), ...(isSup ? [{ to: '/supervisor', label: 'Supervisor' }] : []), ...(isSafe && !isAdmin ? [{ to: '/safeguarding', label: 'Safeguarding' }] : []), ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : [])]
  const mine: L[] = user ? [{ to: '/dashboard', label: 'Your space', k: 'nav.yourSpace' }] : []
  const allLinks = [...mine, ...primaryLinks, ...secondaryLinks, ...roleLinks]
  const moreLinks = [...secondaryLinks, ...roleLinks]
  const { prefs, setPrefs } = usePreferences()
  const { t } = useI18n()
  useDoubleEscape(prefs.escExit)
  usePrivacyScreen(prefs)
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const { nav: navRef, box, ready } = useNavIndicator(pathname)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 14)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  // Animate only when moving between top-level sections. Keying on the full URL would remount pages that
  // intentionally keep state across a URL change (for example the admin editor after the first save).
  const section = pathname.split('/')[1] ?? ''
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); menuBtn.current?.focus() } }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open])

  // Published site pages (privacy, terms and so on). Only pages that exist are linked, so there are no dead links.
  // The list is only fetched once the footer is close to the screen, so most page views do not make this request at all.
  const footerRef = useRef<HTMLElement>(null)
  const [nearFooter, setNearFooter] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = footerRef.current
    if (nearFooter || !el) return
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNearFooter(true); io.disconnect() } }, { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [nearFooter])
  const pages = useQuery({ queryKey: ['cms-pages', 'published'], queryFn: fetchPageList, enabled: isSupabaseConfigured && nearFooter, staleTime: 10 * 60_000, retry: 0 })
  const footerPages = corePages(pages.data ?? [])

  return (
    <SeoProvider neutralTitle={prefs.neutralTitle}>
    <div className="min-h-screen flex flex-col max-md:pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <Ambient />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent focus:text-accent-ink focus:px-5 focus:py-3 focus:font-semibold">{t('nav.skip')}</a>
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
        <div className={`glass glass-deep mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-[1.5rem] py-2 ps-4 pe-2 transition-[padding,box-shadow] duration-500 ease-out xl:rounded-full sm:gap-3 ${scrolled ? 'shadow-float' : ''}`}>
          <Link viewTransition to="/" className="group inline-flex shrink-0 items-center min-h-[44px] min-w-[44px] rounded-full transition-opacity duration-200 hover:opacity-90"><Wordmark /></Link>
          <nav ref={navRef} aria-label={t('nav.main')} className="relative hidden xl:flex items-center gap-0.5 whitespace-nowrap">
            <span aria-hidden className={`pointer-events-none absolute inset-y-0 rounded-full border border-accent/30 bg-accent/15 shadow-[inset_0_1px_0_rgb(var(--glass-hi)/0.12),0_0_24px_-8px_rgb(var(--glow)/0.6)] ${ready ? 'transition-[transform,width,opacity] duration-500 ease-out' : ''}`}
              style={{ width: box?.w ?? 0, transform: `translateX(${box?.x ?? 0}px)`, opacity: box ? 1 : 0, left: 0 }} />
            {[...mine, ...primaryLinks].map(l => <NavLink viewTransition key={l.to} to={l.to} className={navCls}>{l.k ? t(l.k) : l.label}</NavLink>)}
            <MoreMenu links={moreLinks} />
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ButtonLink to="/get-help" variant="support" size="sm" className="whitespace-nowrap sm:!px-5 sm:text-base max-[399px]:!whitespace-normal max-[399px]:!px-3 max-[399px]:!leading-[1.15] max-[399px]:text-[13px]">{t('header.getHelp')}</ButtonLink>
            <QuickExitButton escExit={prefs.escExit} className="max-sm:hidden whitespace-nowrap" />
            <QuickExitButton compact escExit={prefs.escExit} className="sm:hidden" />
            <button ref={menuBtn} type="button" className="xl:hidden grid shrink-0 min-h-[44px] min-w-[44px] place-items-center rounded-full border border-line-strong/60 transition duration-200 hover:border-accent/60 hover:bg-accent/10" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen(o => !o)}>
              <span className="sr-only">{t('nav.menu')}</span>{open ? <X aria-hidden size={20} /> : <Menu aria-hidden size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="mnav" aria-label={t('nav.mobile')} className="glass glass-deep xl:hidden absolute inset-x-3 top-[calc(100%+0.5rem)] mx-auto flex max-h-[70vh] max-w-6xl flex-col gap-0.5 overflow-y-auto rounded-[1.5rem] p-2 sm:inset-x-5 [animation:modal-in_.3s_var(--ease-out)_both]">
            {allLinks.map(l => <NavLink viewTransition key={l.to} to={l.to} className={sheetCls}>{l.k ? t(l.k) : l.label}</NavLink>)}
          </nav>
        )}
      </header>
      <QuickExitNotice />
      <PwaStatus />

      <main id="main" className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-12"><div key={section} className={pathname === '/calm/rescue' ? undefined : 'page-enter'}><Outlet /></div></main>

      <footer ref={footerRef} className="mt-12 px-3 pb-6 sm:px-5">
        <div className="glass glass-light mx-auto grid max-w-6xl gap-10 rounded-[1.75rem] p-6 sm:p-10 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1.25fr]">
          <section aria-labelledby="f-about" className="space-y-5 text-sm text-muted">
            <h2 id="f-about" className="sr-only">{t('footer.about')}</h2>
            <Link viewTransition to="/" className="inline-flex min-h-[44px] items-center text-ink"><Wordmark always /></Link>
            <p className="font-display text-lg leading-snug text-ink measure">{t('footer.tagline')}</p>
            <p className="measure">{t('footer.statement')}</p>
            <CreditBox />
          </section>

          <nav aria-labelledby="f-safety" className="space-y-2 text-sm">
            <h2 id="f-safety" className="font-display font-semibold text-ink">{t('footer.safety')}</h2>
            <ul>
              <li><Link viewTransition className={footLink} to="/get-help">{t('header.getHelp')}<ArrowUpRight aria-hidden size={14} className="opacity-0 transition duration-200 group-hover:opacity-100 rtl:-scale-x-100" /></Link></li>
              <li><Link viewTransition className={footLink} to="/faq">{t('footer.faq')}<ArrowUpRight aria-hidden size={14} className="opacity-0 transition duration-200 group-hover:opacity-100 rtl:-scale-x-100" /></Link></li>
              {footerPages.map(p => <li key={p.slug}><Link viewTransition className={footLink} to={`/p/${p.slug}`}>{p.title}<ArrowUpRight aria-hidden size={14} className="opacity-0 transition duration-200 group-hover:opacity-100 rtl:-scale-x-100" /></Link></li>)}
              {(pages.data?.length ?? 0) > 0 && <li><Link viewTransition className={footLink} to="/p">{t('footer.allPolicies')}<ArrowUpRight aria-hidden size={14} className="opacity-0 transition duration-200 group-hover:opacity-100 rtl:-scale-x-100" /></Link></li>}
            </ul>
          </nav>

          <section aria-labelledby="f-options" className="space-y-5 text-sm text-muted md:col-span-2 lg:col-span-1">
            <h2 id="f-options" className="font-display font-semibold text-ink">{t('footer.options')}</h2>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t('opt.display')}>
              <button className={optCls} aria-pressed={prefs.contrast === 'high'} onClick={() => setPrefs(p => ({ ...p, contrast: p.contrast === 'high' ? 'normal' : 'high' }))}>{t('opt.contrast')}</button>
              <button className={optCls} aria-pressed={prefs.text === 'large'} onClick={() => setPrefs(p => ({ ...p, text: p.text === 'large' ? 'normal' : 'large' }))}>{t('opt.text')}</button>
              <button className={optCls} aria-pressed={prefs.motion === 'reduced'} onClick={() => setPrefs(p => ({ ...p, motion: p.motion === 'reduced' ? 'normal' : 'reduced' }))}>{t('opt.motion')}</button>
              <fieldset className="glass glass-light inline-flex rounded-full p-0.5 !shadow-none">
                <legend className="sr-only">{t('opt.theme')}</legend>
                {THEMES.map(th => (
                  <label key={th.value} className="relative cursor-pointer">
                    <input type="radio" name="sh-theme" value={th.value} checked={prefs.theme === th.value}
                      onChange={() => setPrefs(p => ({ ...p, theme: th.value }))} className="peer sr-only" />
                    <span className="inline-flex items-center min-h-[44px] px-4 rounded-full text-sm text-muted transition-colors duration-200 hover:text-ink peer-checked:btn-primary peer-checked:font-semibold peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">{t(th.k)}</span>
                  </label>
                ))}
              </fieldset>
            </div>
            <fieldset className="space-y-2">
              <legend className="font-medium text-ink">{t('opt.privacy')}</legend>
              <div className="flex flex-wrap gap-2">
                <button className={optCls} aria-pressed={prefs.escExit} onClick={() => setPrefs(p => ({ ...p, escExit: !p.escExit }))}>{t('opt.esc')}</button>
                <button className={optCls} aria-pressed={prefs.blurAway} onClick={() => setPrefs(p => ({ ...p, blurAway: !p.blurAway }))}>{t('opt.blur')}</button>
                <button className={optCls} aria-pressed={prefs.neutralTitle} onClick={() => setPrefs(p => ({ ...p, neutralTitle: !p.neutralTitle }))}>{t('opt.title')}</button>
              </div>
              <p>{t('opt.privacyNote')}</p>
            </fieldset>
            <div>{user ? <button className={optCls} onClick={signOut}>{t('auth.signOut')}</button>
                    : <Link viewTransition className={`${optCls} inline-flex items-center`} to="/sign-in">{t('auth.signIn')}</Link>}</div>
          </section>
        </div>
      </footer>
      <BottomNav />
    </div>
    </SeoProvider>
  )
}
