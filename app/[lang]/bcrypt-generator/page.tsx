import ToolPage from "@/components/ToolPage"
import BcryptGenerator from "@/components/hash/BcryptGenerator"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("bcrypt-generator")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="bcrypt-generator">
      <BcryptGenerator t={components.hash} />
    </ToolPage>
  )
}
