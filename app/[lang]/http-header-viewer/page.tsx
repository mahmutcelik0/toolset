import ToolPage from "@/components/ToolPage"
import HttpHeaderViewer from "@/components/api/HttpHeaderViewer"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("http-header-viewer")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="http-header-viewer">
      <HttpHeaderViewer t={components.api} />
    </ToolPage>
  )
}
