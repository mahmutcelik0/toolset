import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { categoryIcons, groupIcons } from "@/components/ToolIcon"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { activeCategories, developerGroups } from "@/lib/tools"

export default function CategoryGrid({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.ui
  const developer = activeCategories.find((c) => c.id === "developer")!

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        {activeCategories.filter((c) => c.id !== "developer").map((cat) => {
          const Icon = categoryIcons[cat.id]
          return (
            <Link key={cat.id} href={localePath(lang, `/category/${cat.id}`)} className="group rounded-xl">
              <Card className="h-full bg-secondary text-secondary-foreground transition-transform group-hover:-translate-y-0.5">
                <CardHeader className="gap-2">
                  <Icon className="mb-2 size-7 text-primary" aria-hidden="true" />
                  <CardTitle className="text-lg font-bold">{t.categories[cat.id].name}</CardTitle>
                  <p className="text-sm font-medium text-primary">{format(t.toolsCount, { count: cat.toolCount })}</p>
                </CardHeader>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-2xl font-bold tracking-tight">{t.categories.developer.name}</h2>
          <Link href={localePath(lang, "/category/developer")} className="flex items-center gap-2 text-sm font-medium text-primary">
            {format(t.toolsCount, { count: developer.toolCount })}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {developerGroups.map(({ id, tools }) => {
            const Icon = groupIcons[id]
            return (
              <Card key={id} className="gap-3">
                <CardHeader>
                  <CardTitle>
                    <h3>
                      <Link href={localePath(lang, `/category/developer/${id}`)} className="flex items-center gap-2 hover:text-primary">
                        <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate">{t.groups[id]}</span>
                        <span className="ml-auto text-xs font-normal text-muted-foreground">{tools.length}</span>
                      </Link>
                    </h3>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-1.5 text-sm">
                    {tools.slice(0, 3).map((tool) => (
                      <li key={tool.id} className="truncate">
                        <Link href={localePath(lang, tool.href!)} className="text-muted-foreground hover:text-primary">
                          {dict.tools[tool.id as keyof Dictionary["tools"]].name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </section>
  )
}
