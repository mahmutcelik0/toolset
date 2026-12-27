import { ImageResponse } from "next/og"
import { isLocale, locales } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionary"

// Paylaşım görseli: her dil için derleme sırasında bir kez üretilir
export const dynamic = "force-static"

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLocale(lang)) return new Response(null, { status: 404 })
  const { ui } = await getDictionary(lang)

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#04050A", color: "#F4F6FB" }}>
        <div style={{ display: "flex", fontSize: 44 }}>
          toolset<span style={{ color: "#D3F51D" }}>app</span>
        </div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 76, lineHeight: 1.15 }}>{ui.homeTitle}</div>
        <div style={{ display: "flex", marginTop: 48, width: 160, height: 14, background: "#0245CA" }} />
      </div>
    ),
    { width: 1200, height: 630 }
  )
}
