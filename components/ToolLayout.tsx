import Link from "next/link"
import AdSlot from "@/components/AdSlot"
import FavoriteButton from "@/components/FavoriteButton"
import RelatedTools from "@/components/RelatedTools"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { getToolById } from "@/lib/tools"

export default function ToolLayout({ lang, dict, title, description, toolId, children }: {
  lang: Locale
  dict: Dictionary
  title: string
  description: string
  toolId: string
  children: React.ReactNode
}) {
  const category = getToolById(toolId)!.category

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-6 py-6">
      <Breadcrumb>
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
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h1 className="font-heading text-3xl font-extrabold tracking-tight">{title}</h1>
          <FavoriteButton toolId={toolId} />
        </div>
        <p className="text-muted-foreground">{description}</p>
      </div>

      <AdSlot slot="1234567890" className="min-h-[90px]" />

      {children}

      <AdSlot slot="0987654321" className="mt-2 min-h-[90px]" />

      <RelatedTools toolId={toolId} lang={lang} dict={dict} />
    </main>
  )
}
