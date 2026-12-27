import ToolPage from "@/components/ToolPage"
import JwtExpiryChecker from "@/components/jwt/JwtExpiryChecker"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("jwt-expiry-checker")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="jwt-expiry-checker">
      <JwtExpiryChecker t={components.jwt} />
    </ToolPage>
  )
}
