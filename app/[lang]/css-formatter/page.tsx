import ToolPage from "@/components/ToolPage"
import CodeTransform from "@/components/format/CodeTransform"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("css-formatter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="css-formatter">
      <CodeTransform tool="css-format" t={components.format} />
    </ToolPage>
  )
}
