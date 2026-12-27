import ToolPage from "@/components/ToolPage"
import SitemapGenerator from "@/components/seo/SitemapGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sitemap-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sitemap-generator">
      <SitemapGenerator t={components.seo} />
    </ToolPage>
  )
}
