import ToolPage from "@/components/ToolPage"
import FakeData from "@/components/productivity/FakeData"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("fake-data")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="fake-data">
      <FakeData t={components.productivity} />
    </ToolPage>
  )
}
