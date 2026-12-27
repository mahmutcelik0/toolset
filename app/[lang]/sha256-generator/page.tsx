import ToolPage from "@/components/ToolPage"
import Sha256Generator from "@/components/hash/Sha256Generator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sha256-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sha256-generator">
      <Sha256Generator t={components.hash} />
    </ToolPage>
  )
}
