import type { Metadata } from "next"
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google"
import Header from "@/components/Header"
import Footer from "@/components/Footer"
import CommandPalette from "@/components/CommandPalette"
import OfflineSupport from "@/components/OfflineSupport"
import { Toaster } from "@/components/ui/toast"
import { localeConfig, locales } from "@/lib/i18n/config"
import { getDictionary } from "@/lib/i18n/dictionary"
import { I18nProvider } from "@/lib/i18n/I18nProvider"
import { getLocale, type LangProps } from "@/lib/i18n/metadata"
import { SITE_URL, ADSENSE_CLIENT } from "@/lib/site"
import "../globals.css"

const geistSans = Geist({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-geist-sans" })
const geistMono = Geist_Mono({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-geist-mono" })

const display = Bricolage_Grotesque({ subsets: ["latin", "latin-ext"], variable: "--font-display" })

export const dynamicParams = false

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const lang = await getLocale(params)
  const { ui: t } = await getDictionary(lang)
  return {
    manifest: `/${lang}/manifest.webmanifest`,
    title: { default: t.siteTitle, template: "%s | toolsetapp" },
    description: t.siteDescription,
    metadataBase: new URL(SITE_URL),
  }
}

export default async function RootLayout({ children, params }: LangProps & { children: React.ReactNode }) {
  const lang = await getLocale(params)
  const dict = await getDictionary(lang)

  return (
    <html
      lang={localeConfig[lang].hreflang[0]}
      dir={localeConfig[lang].dir}
      className={`dark ${geistSans.variable} ${geistMono.variable} ${display.variable}`}
    >
      <head>
        {/* AdSense site doğrulaması ve otomatik reklamlar */}
        <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`} crossOrigin="anonymous" />
      </head>
      <body
        suppressHydrationWarning
        className="flex min-h-screen flex-col antialiased"
      >
        <I18nProvider lang={lang} ui={dict.ui} tools={dict.tools}>
          <Header lang={lang} ui={dict.ui} />
          {children}
          <Footer lang={lang} dict={dict} />
          <CommandPalette />
          <Toaster />
          <OfflineSupport />
        </I18nProvider>
      </body>
    </html>
  )
}
