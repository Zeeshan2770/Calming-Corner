import { useState, type ChangeEvent } from 'react'
import * as api from '@/services/seo'

/** Upload button + live preview for an image field. On success the field is filled with the new public https address. */
export function ImageUpload({ label, name, value, onUploaded }: { label: string; name: string; value: string; onUploaded: (url: string) => void }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null)
  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    const bad = api.checkSiteImage(f); if (bad) { setErr(bad); return }
    setBusy(true); setErr(null)
    try { onUploaded(await api.uploadSiteImage(f, name)) }
    catch (x) { setErr((x as Error).message === 'forbidden' ? 'Only administrators can upload images (and migration 22 must be applied).' : 'The upload failed. Check your connection and that migration 22 has been applied.') }
    finally { setBusy(false) }
  }
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-line p-3">
      {value ? <img src={value} alt="" className="h-16 w-auto max-w-[8rem] rounded-lg border border-line object-cover" /> : <div className="flex h-16 w-28 items-center justify-center rounded-lg border border-dashed border-line-strong text-xs text-muted">No image</div>}
      <div className="space-y-1">
        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-line-strong px-4 text-sm font-medium hover:bg-surface-2 focus-within:ring-2">
          {busy ? 'Uploading…' : `Upload ${label}`}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={pick} />
        </label>
        <p className="text-sm text-muted">PNG, JPG or WebP, up to 10 MB. Or paste an https address below.</p>
        {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      </div>
    </div>
  )
}
