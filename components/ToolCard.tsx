import Link from "next/link"
import FavoriteButton from "@/components/FavoriteButton"
import { Badge } from "@/components/ui/badge"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ToolIcon } from "@/components/ToolIcon"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import type { Tool } from "@/lib/tools"

export default function ToolCard({ tool, lang, dict }: { tool: Tool; lang: Locale; dict: Pick<Dictionary, "ui" | "tools"> }) {
  const text = dict.tools[tool.id as keyof Dictionary["tools"]]

  const card = (
    <Card className="h-full transition-colors group-hover:bg-accent group-hover:ring-primary/60">
      <CardHeader className="gap-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-secondary-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <ToolIcon tool={tool} className="size-5" />
          </span>
          {!tool.href && <Badge variant="outline">{dict.ui.comingSoon}</Badge>}
        </div>
        <CardTitle>{text.name}</CardTitle>
        <CardDescription className="line-clamp-2">{text.description}</CardDescription>
      </CardHeader>
    </Card>
  )

  if (!tool.href) return <div className="opacity-60">{card}</div>

  // Yıldız düğmesi bağlantının dışında: <a> içinde <button> geçersiz HTML olur
  return (
    <div className="relative">
      <Link href={localePath(lang, tool.href)} className="group block h-full rounded-xl">
        {card}
      </Link>
      <FavoriteButton toolId={tool.id} className="absolute top-4 right-3" />
    </div>
  )
}
