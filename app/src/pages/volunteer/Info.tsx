import { Link } from 'react-router-dom'
import { Alert, ButtonLink, Card } from '@/components/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { usePeerChat } from '@/features/support/hooks'
import { useMyVolunteer } from '@/features/volunteer/hooks'

export default function VolunteerInfo() {
  const { user } = useAuth(); const me = useMyVolunteer(), chatOn = usePeerChat().data === true
  return (
    <div className="max-w-3xl space-y-8">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold">I want to help</h1>
        <p className="text-lg text-muted">Trained Peer Support Volunteers listen, stay with someone for a moment, and point them to the right help. They are not therapists, counsellors or doctors, and they never diagnose or treat.</p>
      </header>
      {!chatOn && <Alert tone="warn" title="Live chat is not open yet">Volunteers will not talk with anyone until training, supervision and safeguarding are fully in place and the Calming Corner team switches chat on. Applying now helps us build a trained, supervised team first.</Alert>}
      <Card className="space-y-3"><h2 className="text-xl font-semibold">What happens</h2>
        <ol className="list-decimal ps-6 space-y-2 text-muted">
          <li>You create an account and send a short application. You choose an alias, so your real name is never shown to people you support.</li>
          <li>The Calming Corner team reviews your application.</li>
          <li>You complete the required training, and a supervisor is assigned to you.</li>
          <li>Only then can you set yourself as available. A supervisor can pause your access at any time if something is wrong.</li>
        </ol></Card>
      <Card className="space-y-3"><h2 className="text-xl font-semibold">What volunteers do not do</h2>
        <ul className="list-disc ps-6 space-y-1 text-muted"><li>Give medical, psychological or legal advice, or diagnose anyone.</li><li>Share personal contact details or meet people outside Calming Corner.</li><li>Handle emergencies alone. Risk is escalated to the team, and people are pointed to emergency services.</li></ul></Card>
      <div className="flex flex-wrap gap-3">
        {!user && <ButtonLink to="/sign-in" state={{ from: '/volunteer/apply' }}>Sign in to apply</ButtonLink>}
        {user && me.data === null && <ButtonLink to="/volunteer/apply">Apply to volunteer</ButtonLink>}
        {user && me.data && <ButtonLink to="/volunteer/dashboard">Go to your volunteer area</ButtonLink>}
        <ButtonLink to="/get-help" variant="support">Need support yourself? Get help now</ButtonLink>
      </div>
      <p className="text-sm text-muted">No account yet? <Link viewTransition className="underline" to="/sign-up">Create one</Link>.</p>
    </div>
  )
}
