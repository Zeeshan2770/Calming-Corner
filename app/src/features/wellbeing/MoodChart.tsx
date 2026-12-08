import { fmtDate } from '@/utils/date'
import { moodWord, type DayStat } from '@/utils/moodStats'

const W = 420, H = 240, L = 74, R = 22, T = 24, B = 34
const sx = (i: number, n: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R))
const sy = (v: number) => T + (1 - (v - 1) / 4) * (H - T - B)

/** One series, one axis, thin line, gaps stay gaps, direct label on the latest point, table alternative. */
export default function MoodChart({ stats }: { stats: DayStat[] }) {
  const n = stats.length
  const withData = stats.filter(s => s.avg != null)
  const segments: string[] = []; let cur: string[] = []
  stats.forEach((s, i) => { if (s.avg == null) { if (cur.length) segments.push(cur.join(' ')); cur = [] } else cur.push(`${cur.length ? 'L' : 'M'}${sx(i, n)},${sy(s.avg)}`) })
  if (cur.length) segments.push(cur.join(' '))
  const lastIdx = stats.map(s => s.avg != null).lastIndexOf(true)
  const label = `Daily average mood over the last ${n} days. ${withData.length} days have entries.`

  if (!withData.length) return <p className="text-muted">No entries in this period yet. When you add some, a simple picture of them will appear here.</p>
  return (
    <figure className="space-y-3">
      <p className="text-sm">You added entries on {withData.length} of the last {n} days. Most recent: <strong>{moodWord(stats[lastIdx].avg)}</strong> on {fmtDate(stats[lastIdx].date)}.</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="w-full max-w-xl h-auto" data-testid="mood-chart">
        {[1, 2, 3, 4, 5].map(v => <line key={v} x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="rgb(var(--line))" strokeWidth={1} strokeOpacity={v === 3 ? 0.9 : 0.4} />)}
        {([[1, 'Very low'], [3, 'Okay'], [5, 'Very good']] as const).map(([v, t]) => <text key={v} x={L - 8} y={sy(v) + 4} textAnchor="end" fontSize={13} fill="rgb(var(--muted))">{t}</text>)}
        {[0, Math.floor((n - 1) / 2), n - 1].map(i => <text key={i} x={sx(i, n)} y={H - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize={13} fill="rgb(var(--muted))">{fmtDate(stats[i].date, { day: 'numeric', month: 'short' })}</text>)}
        {segments.map((d, i) => <path key={i} d={d} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
        {stats.map((s, i) => s.avg == null ? null : (
          <g key={s.date}>
            <circle cx={sx(i, n)} cy={sy(s.avg)} r={4.5} fill="rgb(var(--accent))" stroke="rgb(var(--surface))" strokeWidth={2} />
            <circle cx={sx(i, n)} cy={sy(s.avg)} r={12} fill="transparent"><title>{`${fmtDate(s.date)}: ${moodWord(s.avg)}${s.count > 1 ? ` (average of ${s.count})` : ''}`}</title></circle>
          </g>
        ))}
        {lastIdx >= 0 && <text x={Math.min(sx(lastIdx, n) + 4, W - 4)} y={sy(stats[lastIdx].avg!) - 12} textAnchor={sx(lastIdx, n) > W / 2 ? 'end' : 'start'} fontSize={14} fontWeight={600} fill="rgb(var(--ink))">{moodWord(stats[lastIdx].avg)}</text>}
      </svg>
      <figcaption className="text-sm text-muted">Gaps mean no entry that day. They are not a problem.</figcaption>
      <details className="text-sm">
        <summary className="cursor-pointer min-h-[44px] inline-flex items-center underline">View as a table</summary>
        <table className="mt-2 w-full text-start"><caption className="sr-only">Daily average mood</caption>
          <thead><tr><th className="py-1 pe-4">Date</th><th className="py-1">Mood</th></tr></thead>
          <tbody>{withData.map(s => <tr key={s.date} className="border-t border-line"><td className="py-1 pe-4">{fmtDate(s.date)}</td><td className="py-1">{moodWord(s.avg)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}
