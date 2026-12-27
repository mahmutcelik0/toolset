import ToolPage from "@/components/ToolPage"
import DateDifferenceCalculator from "@/components/time/DateDifferenceCalculator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("date-difference-calculator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="date-difference-calculator">
      <DateDifferenceCalculator t={components.time} />
    </ToolPage>
  )
}
