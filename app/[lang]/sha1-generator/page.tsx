import ToolPage from "@/components/ToolPage"
import Sha1Generator from "@/components/hash/Sha1Generator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sha1-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sha1-generator">
      <Sha1Generator t={components.hash} />
    </ToolPage>
  )
}
