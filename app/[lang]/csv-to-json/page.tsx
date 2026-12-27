import ToolPage from "@/components/ToolPage"
import CsvJson from "@/components/convert/CsvJson"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("csv-to-json")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="csv-to-json">
      <CsvJson mode="csv-to-json" t={components.convert} />
    </ToolPage>
  )
}
