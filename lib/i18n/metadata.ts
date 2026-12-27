import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { alternates, isLocale, localeConfig, localePath, type Locale } from "./config"
import { getDictionary } from "./dictionary"
import type { PageSlug } from "@/lib/pages"

export interface LangProps {
  params: Promise<{ lang: string }>
}

export async function getLocale(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  return lang
}

/** Open Graph ve Twitter kartı. Alt sayfadaki openGraph üsttekini ezdiği için her sayfa bunu kullanır */
export function social(lang: Locale, path: string, title: string, description: string): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: `/${lang}/og.png`, width: 1200, height: 630, alt: title }]
  return {
    openGraph: { title, description, url: localePath(lang, path), siteName: "toolsetapp", locale: localeConfig[lang].ogLocale, type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}

export function toolMetadata(slug: PageSlug) {
  return async ({ params }: LangProps): Promise<Metadata> => {
    const lang = await getLocale(params)
    const { title, description } = (await getDictionary(lang)).pages[slug]
    return {
      title,
      description,
      alternates: alternates(lang, `/${slug}`),
      ...social(lang, `/${slug}`, title, description),
    }
  }
}
