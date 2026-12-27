import ToolCard from "@/components/ToolCard"
import type { Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import type { Tool } from "@/lib/tools"

export default function ToolGrid({ tools, lang, dict }: { tools: Tool[]; lang: Locale; dict: Pick<Dictionary, "ui" | "tools"> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map((tool) => (
        <ToolCard key={tool.id} tool={tool} lang={lang} dict={dict} />
      ))}
    </div>
  )
}
