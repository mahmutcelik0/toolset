import { Gift, Lock, UserRoundX, Zap } from "lucide-react"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Dictionary } from "@/lib/i18n/dictionary"

export default function WhyToolset({ dict }: { dict: Dictionary }) {
  const t = dict.ui
  const features = [
    { icon: Zap, title: t.fastTitle, description: t.fastText },
    { icon: Lock, title: t.privateTitle, description: t.privateText },
    { icon: Gift, title: t.freeTitle, description: t.freeText },
    { icon: UserRoundX, title: t.signupTitle, description: t.signupText },
  ]

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <h2 className="mb-8 font-heading text-2xl font-bold tracking-tight">{t.whyTitle}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, description }) => (
          <Card key={title}>
            <CardHeader className="gap-2">
              <Icon className="mb-3 size-6 text-primary" aria-hidden="true" />
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
    </section>
  )
}
