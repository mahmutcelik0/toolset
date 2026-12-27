import ToolPage from "@/components/ToolPage"
import PdfSplit from "@/components/pdf/PdfSplit"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-splitter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-splitter">
      <PdfSplit t={components.pdf} />
    </ToolPage>
  )
}
