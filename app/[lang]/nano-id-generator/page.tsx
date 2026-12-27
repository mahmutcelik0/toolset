import ToolPage from "@/components/ToolPage"
import NanoIdGenerator from "@/components/uuid/NanoIdGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("nano-id-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="nano-id-generator">
      <NanoIdGenerator t={components.other} />
    </ToolPage>
  )
}
