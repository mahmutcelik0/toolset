import ToolPage from "@/components/ToolPage"
import PortNumberReference from "@/components/network/PortNumberReference"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("port-number-reference")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="port-number-reference">
      <PortNumberReference t={components.network} />
    </ToolPage>
  )
}
