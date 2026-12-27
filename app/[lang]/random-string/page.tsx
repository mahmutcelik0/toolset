import ToolPage from "@/components/ToolPage"
import RandomString from "@/components/productivity/RandomString"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("random-string")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="random-string">
      <RandomString t={components.productivity} />
    </ToolPage>
  )
}
