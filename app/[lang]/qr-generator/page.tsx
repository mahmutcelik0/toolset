import ToolPage from "@/components/ToolPage"
import QrGenerator from "@/components/productivity/QrGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("qr-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="qr-generator">
      <QrGenerator t={components.productivity} />
    </ToolPage>
  )
}
