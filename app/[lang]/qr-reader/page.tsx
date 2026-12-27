import ToolPage from "@/components/ToolPage"
import QrReader from "@/components/productivity/QrReader"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("qr-reader")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="qr-reader">
      <QrReader t={components.productivity} />
    </ToolPage>
  )
}
