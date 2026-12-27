import type { Dictionary } from "@/lib/i18n/dictionary"

export interface Content {
  steps: string[]
  faq: { q: string; a: string }[]
}

/** Araç sayfasının altındaki açıklayıcı metin (sunucuda üretilir) */
export default function ToolContent({ content, ui }: { content: Content; ui: Dictionary["ui"] }) {
  return (
    <div className="mt-6 flex max-w-3xl flex-col gap-8 border-t border-border pt-6">
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-bold">{ui.howTo}</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-muted-foreground">
          {content.steps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-xl font-bold">{ui.faq}</h2>
        {content.faq.map(({ q, a }) => (
          <div key={q} className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold">{q}</h3>
            <p className="text-sm text-muted-foreground">{a}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
