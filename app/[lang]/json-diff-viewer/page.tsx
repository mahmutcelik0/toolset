import ToolPage from "@/components/ToolPage"
import JsonDiffViewer from "@/components/json/JsonDiffViewer"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-diff-viewer")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-diff-viewer">
      <JsonDiffViewer t={components.json} />
    </ToolPage>
  )
}
