// Real-user measurements for THIS browser session only. Nothing is sent anywhere, stored, or tied to a person: the numbers
// live in memory and are shown on the admin Performance screen. They describe the device and connection of whoever
// opened the admin, so they are a spot check, not a statistic about your visitors.

export interface VitalsSnapshot {
  lcp: number | null          // ms
  cls: number                 // unitless, session-window maximum like the web-vitals library
  inp: number | null          // ms, approximate: worst interaction seen so far (null = no interaction yet)
  fcp: number | null
  ttfb: number | null
  navigationType: string | null
  startedAt: number
}
const state: VitalsSnapshot = { lcp: null, cls: 0, inp: null, fcp: null, ttfb: null, navigationType: null, startedAt: Date.now() }
let started = false

function observe(type: string, cb: (e: PerformanceEntry[]) => void, extra: Record<string, unknown> = {}) {
  try {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return
    new PerformanceObserver(l => cb(l.getEntries())).observe({ type, buffered: true, ...extra } as PerformanceObserverInit)
  } catch { /* unsupported in this browser */ }
}

export function startVitals() {
  if (started || typeof PerformanceObserver === 'undefined') return
  started = true
  observe('largest-contentful-paint', es => { const l = es[es.length - 1]; if (l) state.lcp = l.startTime })
  observe('paint', es => { for (const e of es) if (e.name === 'first-contentful-paint') state.fcp = e.startTime })
  // Layout shift: the largest "session window" (shifts less than 1 s apart, window up to 5 s), ignoring shifts right after input.
  let win = 0, first = 0, last = 0
  observe('layout-shift', es => {
    for (const e of es as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
      if (e.hadRecentInput) continue
      if (win && e.startTime - last < 1000 && e.startTime - first < 5000) win += e.value; else { win = e.value; first = e.startTime }
      last = e.startTime; state.cls = Math.max(state.cls, win)
    }
  })
  // Interaction to Next Paint, approximated as the longest event duration with an interactionId (>= 40 ms threshold of the Event Timing API).
  observe('event', es => {
    for (const e of es as (PerformanceEntry & { interactionId?: number })[]) if ((e.interactionId ?? 0) > 0) state.inp = Math.max(state.inp ?? 0, e.duration)
  }, { durationThreshold: 40 })
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (nav) { state.ttfb = nav.responseStart; state.navigationType = nav.type }
}
export const readVitals = (): VitalsSnapshot => ({ ...state })

/** Google's published "good / needs improvement" thresholds. */
export const THRESHOLDS = { lcp: [2500, 4000], cls: [0.1, 0.25], inp: [200, 500], fcp: [1800, 3000], ttfb: [800, 1800] } as const
export type Rating = 'good' | 'needs-improvement' | 'poor'
export const rate = (k: keyof typeof THRESHOLDS, v: number | null): Rating | null => (v == null ? null : v <= THRESHOLDS[k][0] ? 'good' : v <= THRESHOLDS[k][1] ? 'needs-improvement' : 'poor')

export interface ResourceSummary {
  requests: number; transferBytes: number; jsBytes: number; imageBytes: number; fontBytes: number
  slowest: { name: string; ms: number }[]; largest: { name: string; bytes: number }[]
  duplicates: { name: string; count: number }[]
  apiRequests: number
}
const short = (u: string) => { try { const x = new URL(u); return x.origin === location.origin ? x.pathname : `${x.host}${x.pathname}` } catch { return u } }
/** Network activity this tab has made so far. Query strings are dropped so no token or search text is shown. */
export function summarizeResources(): ResourceSummary {
  const es = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  const size = (e: PerformanceResourceTiming) => e.transferSize || e.encodedBodySize || 0
  const counts = new Map<string, number>()
  for (const e of es) { const k = short(e.name); counts.set(k, (counts.get(k) ?? 0) + 1) }
  // The same API call made twice in one session usually means two components fetched the same data. Static assets repeat legitimately (cache revalidation).
  const dup = [...counts].filter(([k, n]) => n > 1 && /rest\/v1|\/rpc\//.test(k)).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
  return {
    requests: es.length, transferBytes: es.reduce((s, e) => s + size(e), 0),
    jsBytes: es.filter(e => /\.js($|\?)/.test(e.name)).reduce((s, e) => s + size(e), 0),
    imageBytes: es.filter(e => e.initiatorType === 'img' || /\.(png|jpe?g|webp|avif|svg|gif)($|\?)/.test(e.name)).reduce((s, e) => s + size(e), 0),
    fontBytes: es.filter(e => /\.(woff2?|ttf|otf)($|\?)/.test(e.name)).reduce((s, e) => s + size(e), 0),
    slowest: [...es].sort((a, b) => b.duration - a.duration).slice(0, 5).map(e => ({ name: short(e.name), ms: Math.round(e.duration) })),
    largest: [...es].sort((a, b) => size(b) - size(a)).slice(0, 5).map(e => ({ name: short(e.name), bytes: size(e) })),
    duplicates: dup.slice(0, 8), apiRequests: es.filter(e => /rest\/v1|\/rpc\/|\/auth\/v1/.test(e.name)).length,
  }
}
