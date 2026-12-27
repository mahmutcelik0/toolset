import ToolPage from "@/components/ToolPage"
import YamlToJson from "@/components/json/YamlToJson"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("yaml-to-json")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="yaml-to-json">
      <YamlToJson t={components.json} />
    </ToolPage>
  )
}
