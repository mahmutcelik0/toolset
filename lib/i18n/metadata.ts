import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { alternates, isLocale, localePath, type Locale } from "./config"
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

export function toolMetadata(slug: PageSlug) {
  return async ({ params }: LangProps): Promise<Metadata> => {
    const lang = await getLocale(params)
    const { title, description } = (await getDictionary(lang)).pages[slug]
    return {
      title,
      description,
      alternates: alternates(lang, `/${slug}`),
      openGraph: { title, description, url: localePath(lang, `/${slug}`), locale: lang, type: "website" },
    }
  }
}
