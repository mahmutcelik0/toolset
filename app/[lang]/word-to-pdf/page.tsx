import ToolPage from "@/components/ToolPage"
import WordToPdf from "@/components/pdf/WordToPdf"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("word-to-pdf")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="word-to-pdf">
      <WordToPdf t={components.pdf} />
    </ToolPage>
  )
}
