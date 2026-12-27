import ToolPage from "@/components/ToolPage"
import SortLines from "@/components/text/SortLines"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sort-lines")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sort-lines">
      <SortLines t={components.text} />
    </ToolPage>
  )
}
