import ToolPage from "@/components/ToolPage"
import UserAgentParser from "@/components/api/UserAgentParser"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("user-agent-parser")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="user-agent-parser">
      <UserAgentParser t={components.api} />
    </ToolPage>
  )
}
