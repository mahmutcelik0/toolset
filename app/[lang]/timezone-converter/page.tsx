import ToolPage from "@/components/ToolPage"
import TimezoneConverter from "@/components/time/TimezoneConverter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("timezone-converter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="timezone-converter">
      <TimezoneConverter t={components.time} />
    </ToolPage>
  )
}
