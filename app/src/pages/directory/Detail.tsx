import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Alert, Badge, Button, Card, EmptyState, LoadingState, Textarea } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { useLocs, useOrg, useOrgs, usePro } from '@/features/directory/hooks'
import { costText, dirError, placeText, verifiedText } from '@/features/directory/filter'
import { safeHref } from '@/components/Markdown'
import { AGE_GROUPS, createReferral, label, ORG_KINDS, PRO_KINDS } from '@/services/directory'

const ext = (u: string | null) => { const h = u ? safeHref(u) : null; return h?.kind === 'external' ? h.href : null }
const NotFound = () => <EmptyState title="We couldn't find that listing" action={<Link viewTransition className="underline inline-flex items-center min-h-[44px]" to="/professional-help">Back to the directory</Link>}>It may have been updated and is being re-checked.</EmptyState>

export function ProDetail() {
  const { id = '' } = useParams(); const { user } = useAuth(); const qc = useQueryClient()
  const q = usePro(id), locs = useLocs(), orgs = useOrgs()
  const [msg, setMsg] = useState(''), [consent, setConsent] = useState(false), [err, setErr] = useState<string | null>(null), [sent, setSent] = useState(false)
  const send = useMutation({ mutationFn: () => createReferral(user!.id, id, msg), onSuccess: () => { setSent(true); setErr(null); void qc.invalidateQueries({ queryKey: ['me', user?.id ?? '', 'referrals'] }) }, onError: e => setErr(dirError(e)) })
  if (q.isLoading) return <LoadingState />
  const p = q.data; if (!p) return <NotFound />
  const mine = (locs.data ?? []).filter(l => l.professional_id === p.id || (p.organization_id && l.organization_id === p.organization_id)), c = costText(p), org = orgs.data?.find(o => o.id === p.organization_id)
  const web = ext(p.website)
  return (
    <article className="max-w-3xl space-y-6">
      <Link viewTransition to="/professional-help" className="underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Directory</Link>
      <header className="space-y-2"><h1 className="text-3xl font-semibold">{p.display_name}</h1><p className="text-muted">{label(PRO_KINDS, p.kind)}{org ? ` · ${org.name}` : ''}</p>
        <p><Badge tone="good" icon="✓">Verified</Badge> <span className="text-sm text-muted">{verifiedText(p.verified_at)}. This is not an endorsement or a guarantee of results.</span></p></header>
      {p.bio && <p className="whitespace-pre-wrap">{p.bio}</p>}
      <Card className="space-y-2"><h2 className="text-lg font-semibold">Details</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr] text-sm">
          {p.specialties.length > 0 && <><dt className="font-medium">Works with</dt><dd>{p.specialties.join(', ')}</dd></>}
          {p.age_groups.length > 0 && <><dt className="font-medium">Age groups</dt><dd>{p.age_groups.map(a => label(AGE_GROUPS, a)).join(', ')}</dd></>}
          {p.languages.length > 0 && <><dt className="font-medium">Languages</dt><dd>{p.languages.join(', ')}</dd></>}
          {mine.length > 0 && <><dt className="font-medium">Where</dt><dd>{mine.map(l => <span key={l.id} className="block">{placeText(l)}{l.address ? `, ${l.address}` : ''}</span>)}</dd></>}
          <dt className="font-medium">Cost</dt><dd>{c.text}</dd>
          {p.contact_phone && <><dt className="font-medium">Phone</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={`tel:${p.contact_phone.replace(/[^\d+]/g, '')}`}>{p.contact_phone}</a></dd></>}
          {p.contact_email && <><dt className="font-medium">Email</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={`mailto:${p.contact_email}`}>{p.contact_email}</a></dd></>}
          {web && <><dt className="font-medium">Website</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={web} target="_blank" rel="noopener noreferrer">{web}<span className="sr-only"> (opens in a new tab)</span></a></dd></>}
        </dl></Card>
      {p.accepts_referrals && (
        <Card className="space-y-3" aria-labelledby="rq-h"><h2 id="rq-h" className="text-xl font-semibold">Ask this professional to contact you</h2>
          {sent ? <Alert tone="good" title="Your request was sent">You'll see their reply under <Link viewTransition className="underline" to="/referrals">Your requests</Link>. This does not book an appointment.</Alert>
            : !user ? <p>To send a request you need an account, so the reply can reach you privately. <Link viewTransition className="underline" to="/sign-in">Sign in</Link> or <Link viewTransition className="underline" to="/sign-up">create an account</Link>.</p>
            : <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (consent) { setErr(null); send.mutate() } }}>
              {err && <Alert tone="danger">{err}</Alert>}
              <Textarea label="What would you like them to know? (optional)" value={msg} maxLength={1000} onChange={e => setMsg(e.target.value)} hint="Share only what you're comfortable with. Don't include your address or ID numbers." />
              <label className="flex items-start gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5 mt-1" checked={consent} onChange={e => setConsent(e.target.checked)} /><span>I agree that Calming Corner shares this message with {p.display_name}. They won't see your journal, mood or any other private information.</span></label>
              <Button type="submit" disabled={!consent || send.isPending}>{send.isPending ? 'Sending…' : 'Send request'}</Button></form>}
        </Card>)}
      <Alert tone="warn" title="Need help right now?">Use <Link viewTransition className="underline" to="/get-help">Get help now</Link> or contact your local emergency services.</Alert>
    </article>
  )
}

export function OrgDetail() {
  const { id = '' } = useParams(); const q = useOrg(id), locs = useLocs()
  if (q.isLoading) return <LoadingState />
  const o = q.data; if (!o) return <NotFound />
  const mine = (locs.data ?? []).filter(l => l.organization_id === o.id), web = ext(o.website)
  return (
    <article className="max-w-3xl space-y-6">
      <Link viewTransition to="/professional-help" className="underline inline-flex items-center min-h-[44px]"><span aria-hidden className="inline-block me-1 rtl:-scale-x-100">←</span>Directory</Link>
      <header className="space-y-2"><h1 className="text-3xl font-semibold">{o.name}</h1><p className="text-muted">{label(ORG_KINDS, o.kind)}</p><p><Badge tone="good" icon="✓">Verified</Badge> <span className="text-sm text-muted">Checked by Calming Corner{o.verified_at ? ` on ${o.verified_at}` : ''}. This is not an endorsement.</span></p></header>
      {o.description && <p className="whitespace-pre-wrap">{o.description}</p>}
      <Card className="space-y-2"><h2 className="text-lg font-semibold">Contact</h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr] text-sm">
          {mine.length > 0 && <><dt className="font-medium">Where</dt><dd>{mine.map(l => <span key={l.id} className="block">{placeText(l)}{l.address ? `, ${l.address}` : ''}</span>)}</dd></>}
          {o.contact_phone && <><dt className="font-medium">Phone</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={`tel:${o.contact_phone.replace(/[^\d+]/g, '')}`}>{o.contact_phone}</a></dd></>}
          {o.contact_email && <><dt className="font-medium">Email</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={`mailto:${o.contact_email}`}>{o.contact_email}</a></dd></>}
          {web && <><dt className="font-medium">Website</dt><dd><a className="underline inline-flex items-center min-h-[44px]" href={web} target="_blank" rel="noopener noreferrer">{web}<span className="sr-only"> (opens in a new tab)</span></a></dd></>}
        </dl>
        <p className="text-sm text-muted">Contact them directly. Calming Corner does not pass messages to organizations.</p></Card>
      <Alert tone="warn" title="Need help right now?">Use <Link viewTransition className="underline" to="/get-help">Get help now</Link>.</Alert>
    </article>
  )
}
