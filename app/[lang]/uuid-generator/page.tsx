import ToolPage from "@/components/ToolPage"
import UuidGenerator from "@/components/uuid/UuidGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("uuid-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="uuid-generator">
      <UuidGenerator t={components.other} />
    </ToolPage>
  )
}
