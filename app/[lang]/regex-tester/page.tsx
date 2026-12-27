import ToolPage from "@/components/ToolPage"
import RegexTester from "@/components/regex/RegexTester"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("regex-tester")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="regex-tester">
      <RegexTester t={components.regex} />
    </ToolPage>
  )
}
