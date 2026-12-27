import ToolPage from "@/components/ToolPage"
import RestRequestBuilder from "@/components/api/RestRequestBuilder"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("rest-request-builder")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="rest-request-builder">
      <RestRequestBuilder t={components.api} />
    </ToolPage>
  )
}
