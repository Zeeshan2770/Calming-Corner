import { TABLES } from './config'

export interface AdminLink { to: string; label: string; hint?: string }
export interface AdminGroup { id: string; title: string; blurb: string; links: AdminLink[] }
const t = (table: string, hint?: string): AdminLink => { const c = TABLES.find(x => x.table === table)!; return { to: `/admin/content/${table}`, label: c.label, hint } }

/** One source of truth for the admin sidebar (desktop), the section menu (phone) and the dashboard cards. */
export const ADMIN_GROUPS: AdminGroup[] = [
  { id: 'content', title: 'Content', blurb: 'Articles, resources and pages that visitors read. New items start as drafts and are reviewed before they are published.',
    links: [t('articles'), t('resources'), t('faqs'), t('cms_pages')] },
  { id: 'calm', title: 'Calm Center', blurb: 'Breathing, grounding and wellbeing tools.', links: [t('breathing_exercises'), t('grounding_exercises'), t('wellbeing_exercises')] },
  { id: 'safety', title: 'Help and directory', blurb: 'Safety-critical numbers and verified professionals.',
    links: [t('emergency_resources'), t('organizations'), { to: '/admin/professionals', label: 'Professionals' }, { to: '/safeguarding', label: 'Safeguarding' }] },
  { id: 'people', title: 'Volunteers and chat', blurb: 'Approve and train volunteers, and control peer chat.',
    links: [{ to: '/admin/volunteers', label: 'Volunteers' }, t('volunteer_training_modules'), { to: '/admin/chat', label: 'Peer chat switch' }] },
  { id: 'website', title: 'Website', blurb: 'How the site appears in search and how fast it loads.',
    links: [{ to: '/admin/seo', label: 'SEO & optimization' }, { to: '/admin/performance', label: 'Performance' }] },
]
export const ALL_ADMIN_LINKS = ADMIN_GROUPS.flatMap(g => g.links)
