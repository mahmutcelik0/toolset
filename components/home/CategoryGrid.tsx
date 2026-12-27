import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { categoryIcons } from "@/components/ToolIcon"
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { activeCategories } from "@/lib/tools"

export default function CategoryGrid({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeCategories.map((cat) => {
          const Icon = categoryIcons[cat.id]
          return (
            <Link key={cat.id} href={localePath(lang, `/category/${cat.id}`)} className="group rounded-xl">
              <Card className="h-full bg-secondary text-secondary-foreground transition-transform group-hover:-translate-y-0.5">
                <CardHeader className="gap-2">
                  <Icon className="mb-6 size-8 text-primary" aria-hidden="true" />
                  <CardTitle className="text-2xl font-bold">{dict.ui.categories[cat.id].name}</CardTitle>
                  <CardDescription className="text-secondary-foreground/80">
                    {dict.ui.categories[cat.id].description}
                  </CardDescription>
                  <CardAction className="flex items-center gap-2 text-sm font-medium text-primary">
                    {format(dict.ui.toolsCount, { count: cat.toolCount })}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </CardAction>
                </CardHeader>
              </Card>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
