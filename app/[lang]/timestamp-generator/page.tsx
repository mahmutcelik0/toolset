import ToolPage from "@/components/ToolPage"
import TimestampGenerator from "@/components/time/TimestampGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("timestamp-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="timestamp-generator">
      <TimestampGenerator t={components.time} />
    </ToolPage>
  )
}
