import { splitByTerm } from './highlight'

/** Text with the searched words marked. Rendered as plain text nodes, so nothing in the text can inject markup. */
export default function Highlight({ text, term }: { text: string; term: string }) {
  return <>{splitByTerm(text, term).map((p, i) => p.match ? <mark key={i} className="rounded bg-accent/25 px-0.5 text-ink">{p.text}</mark> : <span key={i}>{p.text}</span>)}</>
}
