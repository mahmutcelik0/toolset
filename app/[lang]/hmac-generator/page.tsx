import ToolPage from "@/components/ToolPage"
import HmacGenerator from "@/components/hash/HmacGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("hmac-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="hmac-generator">
      <HmacGenerator t={components.hash} />
    </ToolPage>
  )
}
