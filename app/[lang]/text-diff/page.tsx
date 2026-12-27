import ToolPage from "@/components/ToolPage"
import TextDiff from "@/components/text/TextDiff"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("text-diff")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="text-diff">
      <TextDiff t={components.text} />
    </ToolPage>
  )
}
