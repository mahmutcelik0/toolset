import ToolPage from "@/components/ToolPage"
import RegexCheatSheet from "@/components/regex/RegexCheatSheet"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("regex-cheat-sheet")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="regex-cheat-sheet">
      <RegexCheatSheet t={components.regex} />
    </ToolPage>
  )
}
