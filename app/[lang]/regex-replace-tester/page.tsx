import ToolPage from "@/components/ToolPage"
import RegexReplaceTester from "@/components/regex/RegexReplaceTester"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("regex-replace-tester")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="regex-replace-tester">
      <RegexReplaceTester t={components.regex} />
    </ToolPage>
  )
}
