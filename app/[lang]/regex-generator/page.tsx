import ToolPage from "@/components/ToolPage"
import RegexGenerator from "@/components/regex/RegexGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("regex-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="regex-generator">
      <RegexGenerator t={components.regex} />
    </ToolPage>
  )
}
