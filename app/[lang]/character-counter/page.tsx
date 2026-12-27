import ToolPage from "@/components/ToolPage"
import CharacterCounter from "@/components/text/CharacterCounter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("character-counter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="character-counter">
      <CharacterCounter t={components.text} />
    </ToolPage>
  )
}
