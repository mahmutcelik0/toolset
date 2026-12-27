import ToolPage from "@/components/ToolPage"
import SubnetCalculator from "@/components/network/SubnetCalculator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("subnet-calculator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="subnet-calculator">
      <SubnetCalculator t={components.network} />
    </ToolPage>
  )
}
