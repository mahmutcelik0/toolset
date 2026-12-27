import ToolPage from "@/components/ToolPage"
import JsonSchemaValidator from "@/components/json/JsonSchemaValidator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-schema-validator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-schema-validator">
      <JsonSchemaValidator t={components.json} />
    </ToolPage>
  )
}
