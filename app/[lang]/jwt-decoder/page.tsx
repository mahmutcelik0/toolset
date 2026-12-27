import ToolPage from "@/components/ToolPage"
import JwtDecoder from "@/components/jwt/JwtDecoder"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("jwt-decoder")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="jwt-decoder">
      <JwtDecoder t={components.jwt} />
    </ToolPage>
  )
}
