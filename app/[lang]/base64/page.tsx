import ToolPage from "@/components/ToolPage"
import Base64Tool from "@/components/encode/Base64Tool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("base64")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="base64">
      <Base64Tool t={components.encode} />
    </ToolPage>
  )
}
