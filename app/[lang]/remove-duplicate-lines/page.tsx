import ToolPage from "@/components/ToolPage"
import RemoveDuplicateLines from "@/components/text/RemoveDuplicateLines"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("remove-duplicate-lines")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="remove-duplicate-lines">
      <RemoveDuplicateLines t={components.text} />
    </ToolPage>
  )
}
