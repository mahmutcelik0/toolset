import ToolPage from "@/components/ToolPage"
import Md5Generator from "@/components/hash/Md5Generator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("md5-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="md5-generator">
      <Md5Generator t={components.hash} />
    </ToolPage>
  )
}
