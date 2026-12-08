import { CreditBox } from '@/components/CreditBox'
import { Card } from '@/components/ui'
import { SITE } from '@/config/site'

export default function About() {
  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-3xl md:text-4xl font-semibold">About Calming Corner</h1>
      <p className="text-xl text-muted">{SITE.mission}</p>
      <Card className="space-y-2"><h2 className="font-semibold text-lg">What we aim to provide</h2>
        <p className="text-muted">Calming tools, plain-language education, a route to trusted people, and a clear path to professional and emergency help.</p></Card>
      <Card className="space-y-2"><h2 className="font-semibold text-lg">What we don't provide</h2>
        <p className="text-muted">Calming Corner is not therapy, psychiatry, a diagnostic tool or an emergency service. Peer volunteers, when they exist, are trained peer supporters, not therapists.</p></Card>
      <Card className="space-y-2"><h2 className="font-semibold text-lg">Privacy</h2>
        <p className="text-muted">We collect as little as possible. Private entries will be visible only to their owner.</p></Card>
      <CreditBox />
    </div>
  )
}
