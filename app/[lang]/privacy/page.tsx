import InfoPage, { infoMetadata } from "@/components/InfoPage"
import type { LangProps } from "@/lib/i18n/metadata"

export const generateMetadata = infoMetadata("privacy")

export default function Page({ params }: LangProps) {
  return <InfoPage params={params} slug="privacy" />
}
