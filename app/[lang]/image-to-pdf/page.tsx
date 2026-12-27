import ToolPage from "@/components/ToolPage"
import ImagesToPdf from "@/components/pdf/ImagesToPdf"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale, toolMetadata, type LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = toolMetadata("image-to-pdf")

export default async function Page({ params }: LangProps) {
  const { components } = await getDictionary(await getLocale(params))

  return (
    <ToolPage params={params} slug="image-to-pdf">
      <ImagesToPdf t={components.pdf} />
    </ToolPage>
  )
}
