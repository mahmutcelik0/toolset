import ToolPage from "@/components/ToolPage"
import JsonMinifier from "@/components/json/JsonMinifier"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("json-minifier")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="json-minifier">
      <JsonMinifier t={components.json} />
    </ToolPage>
  )
}
