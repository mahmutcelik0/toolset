import ToolPage from "@/components/ToolPage"
import CidrCalculator from "@/components/network/CidrCalculator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("cidr-calculator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="cidr-calculator">
      <CidrCalculator t={components.network} />
    </ToolPage>
  )
}
