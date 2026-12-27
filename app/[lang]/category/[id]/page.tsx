import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import ToolGrid from "@/components/ToolGrid"
import { categoryIcons } from "@/components/ToolIcon"
import { Badge } from "@/components/ui/badge"
import {
  activeCategories,
  groups,
  getCategory,
  getToolsByCategory,
  getToolsByGroup,
  type ToolCategoryId,
  type ToolGroupId,
} from "@/lib/tools"
import { alternates, localePath } from "@/lib/i18n/config"
import { getLocale, social } from "@/lib/i18n/metadata"
import { getDictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

interface PageProps {
  params: Promise<{ lang: string; id: ToolCategoryId }>
}

export async function generateStaticParams() {
  // Aracı olmayan kategorinin sayfası üretilmez (404)
  return activeCategories.map((c) => ({ id: c.id }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const lang = await getLocale(params)
  const { id } = await params
  const category = getCategory(id)
  if (!category) return {}

  const { ui } = await getDictionary(lang)
  const { name, description } = ui.categories[category.id]
  const summary = format(ui.categoryDescription, { name, description })
  return {
    title: name,
    description: summary,
    alternates: alternates(lang, `/category/${id}`),
    ...social(lang, `/category/${id}`, name, summary),
  }
}

export default async function CategoryPage({ params }: PageProps) {
  const lang = await getLocale(params)
  const { id } = await params
  const category = getCategory(id)
  if (!category) notFound()

  const dict = await getDictionary(lang)
  const text = dict.ui.categories[category.id]

  const Icon = categoryIcons[category.id]
  const categoryTools = getToolsByCategory(id)
  const isDeveloper = id === "developer"

  const groupedTools = isDeveloper
    ? groups
        .map((group) => ({
          group,
          tools: getToolsByGroup(group.id as ToolGroupId),
        }))
        .filter(({ tools }) => tools.length > 0)
    : null

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <div className="mb-10 flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">{text.name}</h1>
          <p className="text-muted-foreground">{text.description}</p>
        </div>
        <Badge variant="outline" className="ml-auto">
          {format(dict.ui.toolsAvailable, { count: category.toolCount })}
        </Badge>
      </div>

      {groupedTools ? (
        <div className="flex flex-col gap-12">
          {groupedTools.map(({ group, tools: groupToolsList }) => (
            <section key={group.id} className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <h2 className="font-heading text-xl font-bold">
                  <Link href={localePath(lang, `/category/developer/${group.id}`)} className="hover:text-primary">{dict.ui.groups[group.id]}</Link>
                </h2>
                <Badge variant="secondary">{format(dict.ui.toolsCount, { count: groupToolsList.length })}</Badge>
              </div>
              <ToolGrid tools={groupToolsList} lang={lang} dict={dict} />
            </section>
          ))}
        </div>
      ) : (
        <ToolGrid tools={categoryTools} lang={lang} dict={dict} />
      )}
    </main>
  )
}
