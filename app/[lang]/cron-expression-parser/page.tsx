import ToolPage from "@/components/ToolPage"
import CronExpressionParser from "@/components/time/CronExpressionParser"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("cron-expression-parser")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="cron-expression-parser">
      <CronExpressionParser t={components.time} />
    </ToolPage>
  )
}
