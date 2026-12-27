import ToolPage from "@/components/ToolPage"
import JsonFormatter from "@/components/json/JsonFormatter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-formatter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-formatter">
      <JsonFormatter t={components.jsonFormatter} />
    </ToolPage>
  )
}
