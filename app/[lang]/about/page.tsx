import InfoPage, { infoMetadata } from "@/components/InfoPage"
import type { LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = infoMetadata("about")

export default function Page({ params }: LangProps) {
  return <InfoPage params={params} slug="about" />
}
