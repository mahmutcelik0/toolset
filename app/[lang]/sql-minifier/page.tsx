import ToolPage from "@/components/ToolPage"
import CodeTransform from "@/components/format/CodeTransform"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("sql-minifier")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="sql-minifier">
      <CodeTransform tool="sql-minify" t={components.format} />
    </ToolPage>
  )
}
