import ToolPage from "@/components/ToolPage"
import LoremIpsum from "@/components/productivity/LoremIpsum"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("lorem-ipsum")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="lorem-ipsum">
      <LoremIpsum t={components.productivity} />
    </ToolPage>
  )
}
