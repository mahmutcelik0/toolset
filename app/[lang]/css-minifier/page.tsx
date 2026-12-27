import ToolPage from "@/components/ToolPage"
import CSSTools from "@/components/CSSTools"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("css-minifier")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="css-minifier">
      <CSSTools t={components.other} />
    </ToolPage>
  )
}
