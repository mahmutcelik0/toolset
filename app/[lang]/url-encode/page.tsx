import ToolPage from "@/components/ToolPage"
import UrlTool from "@/components/encode/UrlTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("url-encode")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="url-encode">
      <UrlTool t={components.encode} defaultMode="encode" />
    </ToolPage>
  )
}
