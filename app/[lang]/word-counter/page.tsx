import ToolPage from "@/components/ToolPage"
import WordCounter from "@/components/text/WordCounter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("word-counter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="word-counter">
      <WordCounter t={components.text} />
    </ToolPage>
  )
}
