import ToolPage from "@/components/ToolPage"
import HttpStatusCodeLookup from "@/components/api/HttpStatusCodeLookup"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("http-status-code-lookup")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="http-status-code-lookup">
      <HttpStatusCodeLookup t={components.api} />
    </ToolPage>
  )
}
