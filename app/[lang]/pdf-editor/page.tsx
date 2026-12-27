import ToolPage from "@/components/ToolPage"
import PdfEditor from "@/components/pdf/PdfEditor"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-editor")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-editor">
      <PdfEditor t={components.pdfEditor} />
    </ToolPage>
  )
}
