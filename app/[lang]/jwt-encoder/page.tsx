import ToolPage from "@/components/ToolPage"
import JwtEncoder from "@/components/jwt/JwtEncoder"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("jwt-encoder")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="jwt-encoder">
      <JwtEncoder t={components.jwt} />
    </ToolPage>
  )
}
