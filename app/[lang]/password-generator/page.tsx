import ToolPage from "@/components/ToolPage"
import PasswordGenerator from "@/components/productivity/PasswordGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("password-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="password-generator">
      <PasswordGenerator t={components.productivity} />
    </ToolPage>
  )
}
