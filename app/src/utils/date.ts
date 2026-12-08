const pad = (n: number) => String(n).padStart(2, '0')
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`   // local date, not UTC
export const todayLocal = () => toISODate(new Date())
/** The date n days before `from` (default: today), as YYYY-MM-DD. */
export const daysAgo = (n: number, from: string = todayLocal()) => { const d = parseISODate(from); d.setDate(d.getDate() - n); return toISODate(d) }
export function parseISODate(s: string): Date { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d) }
export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat(undefined, opts).format(parseISODate(s))
