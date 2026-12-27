import ToolPage from "@/components/ToolPage"
import JsonToXml from "@/components/json/JsonToXml"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-to-xml")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-to-xml">
      <JsonToXml t={components.json} />
    </ToolPage>
  )
}
