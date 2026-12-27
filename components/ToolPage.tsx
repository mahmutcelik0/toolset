import type { Content } from "@/components/ToolContent"
import ToolLayout from "@/components/ToolLayout"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale } from "@/lib/i18n/metadata"
import { pageToolIds, type PageSlug } from "@/lib/pages"

export default async function ToolPage({
  params,
  slug,
  children,
}: {
  params: Promise<{ lang: string }>
  slug: PageSlug
  children: React.ReactNode
}) {
  const lang = await getLocale(params)
  const dict = await getDictionary(lang)

  return (
    <ToolLayout
      lang={lang}
      dict={dict}
      title={dict.pages[slug].heading}
      description={dict.pages[slug].intro}
      toolId={pageToolIds[slug]}
      content={(dict.content as Partial<Record<PageSlug, Content>>)[slug]}
    >
      {children}
    </ToolLayout>
  )
}
