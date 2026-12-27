import ToolGrid from "@/components/ToolGrid"
import { Separator } from "@/components/ui/separator"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { getRelatedTools } from "@/lib/tools"

export default function RelatedTools({ toolId, lang, dict }: { toolId: string; lang: Locale; dict: Dictionary }) {
  const related = getRelatedTools(toolId)

  if (related.length === 0) return null

  return (
    <section className="mt-8 flex flex-col gap-6">
      <Separator />
      <h2 className="font-heading text-xl font-bold">{dict.ui.relatedTools}</h2>
      <ToolGrid tools={related} lang={lang} dict={dict} />
    </section>
  )
}
