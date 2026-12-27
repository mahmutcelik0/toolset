import ToolPage from "@/components/ToolPage"
import DnsLookup from "@/components/network/DnsLookup"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("dns-lookup")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="dns-lookup">
      <DnsLookup t={components.network} />
    </ToolPage>
  )
}
