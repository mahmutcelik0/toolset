import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import JsonLd from "@/components/JsonLd"
import ToolGrid from "@/components/ToolGrid"
import { groupIcons } from "@/components/ToolIcon"
import { alternates, localePath } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, social } from "@/lib/i18n/metadata"
import { SITE_URL } from "@/lib/site"
import { developerGroups } from "@/lib/tools"

type Props = { params: Promise<{ lang: string; id: string; group: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return developerGroups.map(({ id }) => ({ id: "developer", group: id }))
}

async function load(params: Props["params"]) {
  const { lang: raw, group: name } = await params
  const lang = await getLocale(Promise.resolve({ lang: raw }))
  const group = developerGroups.find((g) => g.id === name)
  if (!group) notFound()
  const dict = await getDictionary(lang)
  return { lang, group, dict, text: dict.ui.groupPages[group.id as keyof typeof dict.ui.groupPages], path: `/category/developer/${group.id}` }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, text, path } = await load(params)
  return { title: text.title, description: text.description, alternates: alternates(lang, path), ...social(lang, path, `${text.title} | toolsetapp`, text.description) }
}

export default async function GroupPage({ params }: Props) {
  const { lang, group, dict, text, path } = await load(params)
  const Icon = groupIcons[group.id]
  const crumbs = [["toolsetapp", ""], [dict.ui.categories.developer.name, "/category/developer"], [text.title, path]]
  const chip = "rounded-full border px-3 py-1 text-sm text-muted-foreground hover:border-primary hover:text-primary"

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-10">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE_URL}${localePath(lang, url)}` })) }} />
      <div className="flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">{text.title}</h1>
          <p className="text-muted-foreground">{text.description}</p>
        </div>
      </div>
      <ToolGrid tools={group.tools} lang={lang} dict={dict} />
      <nav aria-label={dict.ui.categories.developer.name} className="flex flex-wrap gap-2">
        {developerGroups.filter((g) => g.id !== group.id).map((g) => (
          <Link key={g.id} href={localePath(lang, `/category/developer/${g.id}`)} className={chip}>
            {dict.ui.groups[g.id]}
          </Link>
        ))}
      </nav>
    </main>
  )
}
