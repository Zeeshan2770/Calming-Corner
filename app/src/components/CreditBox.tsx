import { SITE } from '@/config/site'
export function CreditBox() {
  return (
    <section aria-labelledby="credits" dir="ltr" lang="en" className="glass glass-light rounded-card p-6 space-y-2 text-start">
      <h2 id="credits" className="text-xs font-semibold tracking-wide text-muted">Built With Purpose</h2>
      <p className="font-semibold">{SITE.credit.primary}</p>
      <p className="text-sm text-accent">{SITE.credit.roles}</p>
      <p className="text-sm text-muted">{SITE.credit.purpose}</p>
      <p className="text-sm italic text-muted">{SITE.mission}</p>
    </section>
  )
}
