import ToolPage from "@/components/ToolPage"
import PdfToImages from "@/components/pdf/PdfToImages"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-to-image")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-to-image">
      <PdfToImages t={components.pdf} />
    </ToolPage>
  )
}
