import ToolPage from "@/components/ToolPage"
import ImageTool from "@/components/image/ImageTool"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("image-compressor")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="image-compressor">
      <ImageTool mode="compress" t={components.image} />
    </ToolPage>
  )
}
