import ToolPage from "@/components/ToolPage"
import UnicodeTool from "@/components/encode/UnicodeTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("unicode-decode")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="unicode-decode">
      <UnicodeTool t={components.encode} defaultMode="decode" />
    </ToolPage>
  )
}
