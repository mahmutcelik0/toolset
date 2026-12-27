import ToolPage from "@/components/ToolPage"
import UnicodeTool from "@/components/encode/UnicodeTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("unicode-encode")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="unicode-encode">
      <UnicodeTool t={components.encode} defaultMode="encode" />
    </ToolPage>
  )
}
