import ToolPage from "@/components/ToolPage"
import XmlToJson from "@/components/json/XmlToJson"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("xml-to-json")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="xml-to-json">
      <XmlToJson t={components.json} />
    </ToolPage>
  )
}
