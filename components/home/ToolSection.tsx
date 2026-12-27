import ToolGrid from "@/components/ToolGrid"
import { Badge } from "@/components/ui/badge"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import type { Tool } from "@/lib/tools"

export default function ToolSection({ title, badge, tools, lang, dict }: {
  title: string
  badge?: string
  tools: Tool[]
  lang: Locale
  dict: Dictionary
}) {
  if (tools.length === 0) return null

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-5 flex items-center gap-3">
        <h2 className="font-heading text-2xl font-bold tracking-tight">{title}</h2>
        {badge && <Badge>{badge}</Badge>}
      </div>
      <ToolGrid tools={tools} lang={lang} dict={dict} />
    </section>
  )
}
