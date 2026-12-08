import { useMemo, useState } from 'react'
import { Alert, Button, Card, Chips, ConfirmDialog, Input, LoadingState } from '@/components/ui'
import MoodChart from '@/features/wellbeing/MoodChart'
import MoodOrb from '@/features/wellbeing/MoodOrb'
import { useMoods, useWrite } from '@/features/wellbeing/hooks'
import { summarize } from '@/features/wellbeing/stats'
import { friendlyError } from '@/lib/errors'
import * as api from '@/services/wellbeing'
import { daysAgo, fmtDate, todayLocal } from '@/utils/date'
import { dailyStats, EMOTIONS, MOOD_LABELS, monthGrid, moodWord, STRESS_LABELS } from '@/utils/moodStats'

const levels = (labels: readonly string[]) => [1, 2, 3, 4, 5].map(n => ({ value: String(n), label: `${n} · ${labels[n]}` }))
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function Mood() {
  const moods = useMoods(), add = useWrite(api.addMood), del = useWrite((_u, id: string) => api.deleteMood(id))
  const [mood, setMood] = useState<string[]>([]), [stress, setStress] = useState<string[]>([]), [emotions, setEmotions] = useState<string[]>([])
  const [date, setDate] = useState(todayLocal()), [msg, setMsg] = useState<{ tone: 'good' | 'danger'; text: string } | null>(null)
  const now = new Date(); const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [selected, setSelected] = useState<string | null>(null), [toDelete, setToDelete] = useState<string | null>(null)
  const entries = moods.data ?? []

  const stats30 = useMemo(() => dailyStats(entries, daysAgo(29), todayLocal()), [entries])
  const s7 = useMemo(() => summarize(entries, 7), [entries]), s30 = useMemo(() => summarize(entries, 30), [entries])
  const grid = useMemo(() => monthGrid(ym.y, ym.m, entries), [ym, entries])
  const dayEntries = selected ? entries.filter(e => e.entry_date.slice(0, 10) === selected) : []
  const monthName = new Date(ym.y, ym.m, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' })
  const shift = (d: number) => { const x = new Date(ym.y, ym.m + d, 1); setYm({ y: x.getFullYear(), m: x.getMonth() }); setSelected(null) }

  const save = async () => {
    setMsg(null)
    if (!mood[0]) return setMsg({ tone: 'danger', text: 'Please choose how your mood is, from 1 to 5.' })
    if (date > todayLocal()) return setMsg({ tone: 'danger', text: 'The date can not be in the future.' })
    try {
      await add.mutateAsync({ entry_date: date, mood: Number(mood[0]), stress: stress[0] ? Number(stress[0]) : null, emotions })
      setMood([]); setStress([]); setEmotions([]); setMsg({ tone: 'good', text: 'Saved. Thank you for checking in with yourself.' })
    } catch (e) { setMsg({ tone: 'danger', text: friendlyError(e) }) }
  }
  const sumText = (s: ReturnType<typeof summarize>) => s.entries
    ? `${s.entries} ${s.entries === 1 ? 'entry' : 'entries'} on ${s.daysLogged} ${s.daysLogged === 1 ? 'day' : 'days'}. Average mood: ${moodWord(s.avgMood)}.${s.avgStress != null ? ` Average stress: ${STRESS_LABELS[Math.round(s.avgStress)]}.` : ''}${s.topEmotions.length ? ` Most often: ${s.topEmotions.join(', ').toLowerCase()}.` : ''}`
    : 'No entries in this period.'

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Mood</h1>
        <p className="text-muted">A private check-in, just for you. It is not a test or a diagnosis, and there are no scores or streaks. Skipping days is completely fine.</p>
      </header>

      <Card className="space-y-5">
        <h2 className="text-xl font-semibold">How are you right now?</h2>
        <div className="space-y-4"><p className="font-medium" id="mood-q">Mood</p><MoodOrb value={Number(mood[0] ?? 0)} onChange={n => setMood([String(n)])} labels={MOOD_LABELS} /><Chips label="Mood from 1 to 5" single options={levels(MOOD_LABELS)} value={mood} onChange={setMood} /></div>
        <div className="space-y-2"><p className="font-medium">Stress <span className="text-muted font-normal">(optional)</span></p><Chips label="Stress from 1 to 5" single options={levels(STRESS_LABELS)} value={stress} onChange={setStress} /></div>
        <div className="space-y-2"><p className="font-medium">Feelings <span className="text-muted font-normal">(optional, pick any)</span></p><Chips label="Feelings" options={EMOTIONS.map(e => ({ value: e, label: e }))} value={emotions} onChange={setEmotions} /></div>
        <Input label="Date" type="date" max={todayLocal()} value={date} onChange={e => setDate(e.target.value)} />
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <Button onClick={save} disabled={add.isPending}>{add.isPending ? 'Saving…' : 'Save check-in'}</Button>
      </Card>

      {moods.isLoading && <LoadingState />}
      {moods.isError && <Alert tone="warn" title="We couldn't load your entries">{friendlyError(moods.error)} <button className="underline" onClick={() => moods.refetch()}>Try again</button></Alert>}

      {moods.data && <>
        <Card className="space-y-2"><h2 className="text-xl font-semibold">Summary</h2>
          <p><strong>Last 7 days.</strong> <span className="text-muted">{sumText(s7)}</span></p>
          <p><strong>Last 30 days.</strong> <span className="text-muted">{sumText(s30)}</span></p>
        </Card>

        <Card className="space-y-3"><h2 className="text-xl font-semibold">Last 30 days</h2><MoodChart stats={stats30} /></Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <Button variant="secondary" onClick={() => shift(-1)} aria-label="Previous month">‹</Button>
            <h2 className="text-xl font-semibold" aria-live="polite">{monthName}</h2>
            <Button variant="secondary" onClick={() => shift(1)} aria-label="Next month" disabled={ym.y === now.getFullYear() && ym.m === now.getMonth()}>›</Button>
          </div>
          <table className="w-full table-fixed border-separate border-spacing-1">
            <caption className="sr-only">Mood calendar, {monthName}. Dots under a date show the mood from 1 to 5.</caption>
            <thead><tr>{DOW.map(d => <th key={d} scope="col" className="text-xs text-muted font-normal py-1">{d}</th>)}</tr></thead>
            <tbody>
              {grid.map((week, wi) => (
                <tr key={wi}>
                  {week.map((c, i) => (
                    <td key={i} className="p-0 text-center">
                      {c && (
                        <button type="button" onClick={() => setSelected(c.date)} aria-pressed={selected === c.date} disabled={c.date > todayLocal()}
                          aria-label={`${fmtDate(c.date)}${c.avg != null ? `: ${moodWord(c.avg)}` : ': no entry'}`}
                          className={`w-full min-h-[44px] rounded-lg border text-sm flex flex-col items-center justify-center gap-1 disabled:opacity-40 ${selected === c.date ? 'border-accent bg-accent/20' : 'border-line'}`}>
                          <span>{Number(c.date.slice(8))}</span>
                          <span aria-hidden className="flex gap-0.5 h-1.5">{c.avg != null && Array.from({ length: Math.round(c.avg) }, (_, k) => <span key={k} className="h-1.5 w-1.5 rounded-full bg-accent" />)}</span>
                        </button>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-muted">The dots under a date show the mood: one dot is very low, five dots is very good.</p>
          {selected && (
            <div className="space-y-2" aria-live="polite">
              <h3 className="font-semibold">{fmtDate(selected)}</h3>
              {!dayEntries.length && <p className="text-muted">No entries this day.</p>}
              {dayEntries.map(e => (
                <div key={e.id} className="rounded-xl bg-surface-2 p-3 flex items-start justify-between gap-3">
                  <p className="text-sm">Mood: <strong>{MOOD_LABELS[e.mood]}</strong>{e.stress != null && <> · Stress: {STRESS_LABELS[e.stress]}</>}{e.emotions.length > 0 && <> · {e.emotions.join(', ')}</>}</p>
                  <Button variant="ghost" className="!px-3" onClick={() => setToDelete(e.id)} aria-label={`Delete entry for ${fmtDate(selected)}`}>Delete</Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </>}

      <ConfirmDialog open={!!toDelete} title="Delete this entry?" confirmLabel="Delete" busy={del.isPending} onCancel={() => setToDelete(null)}
        onConfirm={async () => { try { await del.mutateAsync(toDelete!) } catch (e) { setMsg({ tone: 'danger', text: friendlyError(e) }) } setToDelete(null) }}>
        <p>This removes the entry permanently. It can't be undone.</p>
      </ConfirmDialog>
    </div>
  )
}
