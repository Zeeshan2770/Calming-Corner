import { Link } from 'react-router-dom'
import { useSavedToggle } from './hooks'

export function SaveButton({ kind, id, title }: { kind: 'article' | 'resource'; id: string; title: string }) {
  const s = useSavedToggle({ kind, id })
  if (!s.signedIn) return <Link viewTransition to="/sign-in" className="inline-flex items-center min-h-[44px] px-4 rounded-full border border-line text-sm">Sign in to save</Link>
  return (
    <span className="inline-flex flex-col">
      <button type="button" aria-pressed={s.saved} aria-label={`Save ${title}`} disabled={s.loading || s.busy} onClick={s.toggle}
        className="min-h-[44px] px-4 rounded-full border border-line text-sm font-medium disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent/20">
        <span aria-hidden>{s.saved ? '✓ ' : ''}</span>{s.saved ? 'Saved' : 'Save'}
      </button>
      {s.error && <span role="alert" className="text-sm text-danger">Couldn't update. Try again.</span>}
    </span>
  )
}
