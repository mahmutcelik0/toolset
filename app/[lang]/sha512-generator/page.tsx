import ToolPage from "@/components/ToolPage"
import Sha512Generator from "@/components/hash/Sha512Generator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sha512-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sha512-generator">
      <Sha512Generator t={components.hash} />
    </ToolPage>
  )
}
