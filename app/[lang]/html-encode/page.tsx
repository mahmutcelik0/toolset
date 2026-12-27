import ToolPage from "@/components/ToolPage"
import HtmlTool from "@/components/encode/HtmlTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("html-encode")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="html-encode">
      <HtmlTool t={components.encode} defaultMode="encode" />
    </ToolPage>
  )
}
