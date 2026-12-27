import ToolPage from "@/components/ToolPage"
import PdfTool from "@/components/pdf/PdfTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-splitter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-splitter">
      <PdfTool mode="split" t={components.pdf} />
    </ToolPage>
  )
}
