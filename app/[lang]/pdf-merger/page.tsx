import ToolPage from "@/components/ToolPage"
import PdfMerge from "@/components/pdf/PdfMerge"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("pdf-merger")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="pdf-merger">
      <PdfMerge t={components.pdf} />
    </ToolPage>
  )
}
