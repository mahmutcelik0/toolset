import HandoffText from "@/components/HandoffText"
import NextStep from "@/components/NextStep"
import Link from "next/link"
import AdSlot from "@/components/AdSlot"
import FavoriteButton from "@/components/FavoriteButton"
import JsonLd from "@/components/JsonLd"
import ToolContent, { type Content } from "@/components/ToolContent"
import RelatedTools from "@/components/RelatedTools"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { SITE_URL } from "@/lib/site"
import { getToolById } from "@/lib/tools"

export default function ToolLayout({ lang, dict, title, description, toolId, content, children }: {
  lang: Locale
  dict: Dictionary
  title: string
  description: string
  toolId: string
  content?: Content
  children: React.ReactNode
}) {
  const { category, href, group } = getToolById(toolId)!
  const groupPath = category === "developer" && group ? `/category/developer/${group}` : null
  const url = (path: string) => `${SITE_URL}${localePath(lang, path)}`
  const crumbs = [["toolsetapp", url("")], [dict.ui.categories[category].name, url(`/category/${category}`)], ...(groupPath ? [[dict.ui.groups[group!], url(groupPath)]] : []), [title, url(href!)]]

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 py-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: title,
              description,
              url: url(href!),
              inLanguage: lang,
              applicationCategory: category === "developer" ? "DeveloperApplication" : "UtilitiesApplication",
              operatingSystem: "Any",
              offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            { "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
          ],
        }}
      />

      <Breadcrumb aria-label={dict.ui.breadcrumb}>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={localePath(lang)} />}>toolsetapp</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link href={localePath(lang, `/category/${category}`)} />}>
              {dict.ui.categories[category].name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          {groupPath && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={localePath(lang, groupPath)} />}>{dict.ui.groups[group!]}</BreadcrumbLink>
              </BreadcrumbItem>
            </>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 hyphens-auto break-words font-heading text-3xl font-extrabold tracking-tight">{title}</h1>
          <FavoriteButton toolId={toolId} />
        </div>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <AdSlot slot="1234567890" className="min-h-[90px]" />

      {children}
      <NextStep key={href} />
      <HandoffText />

      <AdSlot slot="0987654321" className="mt-2 min-h-[90px]" />

      {content && <ToolContent content={content} ui={dict.ui} />}

      <RelatedTools toolId={toolId} lang={lang} dict={dict} />
    </main>
  )
}
