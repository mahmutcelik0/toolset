import ToolPage from "@/components/ToolPage"
import ReverseText from "@/components/text/ReverseText"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("reverse-text")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="reverse-text">
      <ReverseText t={components.text} />
    </ToolPage>
  )
}
