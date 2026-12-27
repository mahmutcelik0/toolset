import ToolPage from "@/components/ToolPage"
import JsonEscape from "@/components/json/JsonEscape"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-escape")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-escape">
      <JsonEscape t={components.json} />
    </ToolPage>
  )
}
