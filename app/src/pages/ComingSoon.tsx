import { ButtonLink, Card } from '@/components/ui'

export default function ComingSoon({ title, text, phase }: { title: string; text: string; phase: string }) {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <Card className="space-y-3">
        <p>{text}</p>
        <p className="text-sm text-muted">This area is not built yet (planned for {phase}). Nothing here collects or stores your information.</p>
        <div className="flex flex-wrap gap-2 pt-2">
          <ButtonLink to="/get-help" variant="support">Get help now</ButtonLink>
          <ButtonLink to="/" variant="secondary">Back home</ButtonLink>
        </div>
      </Card>
    </div>
  )
}
