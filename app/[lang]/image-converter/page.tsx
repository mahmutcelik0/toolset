import ToolPage from "@/components/ToolPage"
import ImageConverter from "@/components/image/ImageConverter"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("image-converter")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="image-converter">
      <ImageConverter t={components.image} />
    </ToolPage>
  )
}
