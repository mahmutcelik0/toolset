import ToolPage from "@/components/ToolPage"
import UnixTimestampConverter from "@/components/time/UnixTimestampConverter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("unix-timestamp-converter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="unix-timestamp-converter">
      <UnixTimestampConverter t={components.time} />
    </ToolPage>
  )
}
