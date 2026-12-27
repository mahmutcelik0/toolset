import type { Metadata } from "next"
import HeroSearch from "@/components/home/HeroSearch"
import CategoryGrid from "@/components/home/CategoryGrid"
import ToolSection from "@/components/home/ToolSection"
import MyFavorites from "@/components/home/MyFavorites"
import WhyToolset from "@/components/home/WhyToolset"
import { alternates, localePath } from "@/lib/i18n/config"
import JsonLd from "@/components/JsonLd"
import { SITE_URL } from "@/lib/site"
import { getLocale, social, type LangProps } from "@/lib/i18n/metadata"
import { getDictionary } from "@/lib/i18n/dictionary"
import { popularTools, newTools, specialTools } from "@/lib/tools"

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const lang = await getLocale(params)
  const { ui } = await getDictionary(lang)
  // Layout'taki şablon aynı klasördeki sayfaya uygulanmaz; marka elle eklenir
  const title = `${ui.homeTitle} | toolsetapp`
  return { title, description: ui.siteDescription, alternates: alternates(lang), ...social(lang, "", title, ui.siteDescription) }
}

export default async function Home({ params }: LangProps) {
  const lang = await getLocale(params)
  const dict = await getDictionary(lang)
  const t = dict.ui

  return (
    <main className="flex-1">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "toolsetapp", url: `${SITE_URL}${localePath(lang)}`, description: t.siteDescription, inLanguage: lang }} />
      <HeroSearch lang={lang} dict={dict} />
      <ToolSection lang={lang} dict={dict} title={t.specialTools} tools={specialTools} />
      <MyFavorites />
      <CategoryGrid lang={lang} dict={dict} />
      <ToolSection lang={lang} dict={dict} title={t.popularTools} tools={popularTools} />
      <ToolSection lang={lang} dict={dict} title={t.recentlyAdded} badge={t.newBadge} tools={newTools} />
      <WhyToolset dict={dict} />
    </main>
  )
}
