import ToolPage from "@/components/ToolPage"
import JsonValidator from "@/components/json/JsonValidator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-validator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-validator">
      <JsonValidator t={components.json} />
    </ToolPage>
  )
}
