import ToolPage from "@/components/ToolPage"
import PdfConvert from "@/components/pdf/PdfConvert"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-compressor")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-compressor">
      <PdfConvert mode="compress" t={components.pdf} />
    </ToolPage>
  )
}
