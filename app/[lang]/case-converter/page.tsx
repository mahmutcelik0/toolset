import ToolPage from "@/components/ToolPage"
import CaseConverter from "@/components/text/CaseConverter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("case-converter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="case-converter">
      <CaseConverter t={components.text} />
    </ToolPage>
  )
}
