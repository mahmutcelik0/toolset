import ToolPage from "@/components/ToolPage"
import MetaTagGenerator from "@/components/seo/MetaTagGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("meta-tag-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="meta-tag-generator">
      <MetaTagGenerator t={components.seo} />
    </ToolPage>
  )
}
