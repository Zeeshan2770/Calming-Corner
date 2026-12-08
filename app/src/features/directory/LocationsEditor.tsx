import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Input } from '@/components/ui'
import { dirError, placeText } from './filter'
import * as api from '@/services/directory'

/** Add and remove the places a professional or organization works from. */
export function LocationsEditor({ owner }: { owner: { professional_id: string } | { organization_id: string } }) {
  const qc = useQueryClient(); const id = 'professional_id' in owner ? owner.professional_id : owner.organization_id; const kind = 'professional_id' in owner ? 'pro' : 'org'
  const key = ['locations', kind, id]
  const q = useQuery({ queryKey: key, queryFn: () => ('professional_id' in owner ? api.listMyLocations(id) : api.listOrgLocations(id)) })
  const [country, setCountry] = useState('PK'), [city, setCity] = useState(''), [address, setAddress] = useState(''), [inPerson, setInPerson] = useState(true), [online, setOnline] = useState(false), [err, setErr] = useState<string | null>(null)
  const refresh = () => { void qc.invalidateQueries({ queryKey: key }); void qc.invalidateQueries({ queryKey: ['dir'] }) }
  const add = useMutation({ mutationFn: () => api.addLocation(owner, { country_code: country, city, address, in_person: inPerson, online }), onSuccess: () => { setCity(''); setAddress(''); setErr(null); refresh() }, onError: e => setErr(dirError(e)) })
  const rm = useMutation({ mutationFn: api.removeLocation, onSuccess: refresh, onError: e => setErr(dirError(e)) })
  const valid = /^[A-Za-z]{2}$/.test(country) && (inPerson || online)
  return (
    <section className="space-y-3" aria-labelledby={`loc-${id}`}><h2 id={`loc-${id}`} className="text-xl font-semibold">Where</h2>
      {err && <Alert tone="danger">{err}</Alert>}
      {q.data?.length === 0 && <p className="text-muted">No places added yet. People can't filter by place until you add one.</p>}
      <ul className="space-y-2">{q.data?.map(l => <li key={l.id} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 px-4 py-2"><span className="min-w-0 break-words">{placeText(l)}{l.address ? `, ${l.address}` : ''}</span>
        <Button variant="ghost" aria-label={`Remove ${placeText(l)}`} disabled={rm.isPending} onClick={() => rm.mutate(l.id)}>Remove</Button></li>)}</ul>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); if (valid) add.mutate() }}>
        <Input label="Country code" value={country} maxLength={2} onChange={e => setCountry(e.target.value)} hint="Two letters, e.g. PK" />
        <Input label="City" value={city} onChange={e => setCity(e.target.value)} />
        <div className="sm:col-span-2"><Input label="Address (optional)" value={address} onChange={e => setAddress(e.target.value)} /></div>
        <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5" checked={inPerson} onChange={e => setInPerson(e.target.checked)} />In person</label>
        <label className="flex items-center gap-3 min-h-[44px]"><input type="checkbox" className="h-5 w-5" checked={online} onChange={e => setOnline(e.target.checked)} />Online</label>
        <div className="sm:col-span-2"><Button type="submit" variant="secondary" disabled={!valid || add.isPending}>Add place</Button></div>
      </form>
    </section>
  )
}
