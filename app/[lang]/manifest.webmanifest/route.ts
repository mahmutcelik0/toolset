import { localePath, locales } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionary"
import { getLocale } from "@/lib/i18n/metadata"

export const dynamic = "force-static"

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

// Uygulama olarak kurulum bilgisi; her dil kendi ana sayfasını açar
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const lang = await getLocale(params)
  const { ui } = await getDictionary(lang)
  return Response.json(
    {
      name: "toolsetapp",
      short_name: "toolsetapp",
      description: ui.siteDescription,
      lang,
      start_url: localePath(lang),
      scope: "/",
      display: "standalone",
      background_color: "#04050a",
      theme_color: "#04050a",
      icons: [192, 512].map((size) => ({ src: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" })),
    },
    { headers: { "Content-Type": "application/manifest+json" } }
  )
}
