import type { Metadata } from "next"
import HeroSearch from "@/components/home/HeroSearch"
import CategoryGrid from "@/components/home/CategoryGrid"
import ToolSection from "@/components/home/ToolSection"
import MyFavorites from "@/components/home/MyFavorites"
import WhyToolset from "@/components/home/WhyToolset"
import { alternates } from "@/lib/i18n/config"
import { getLocale, type LangProps } from "@/lib/i18n/metadata"
import { getDictionary } from "@/lib/i18n/dictionary"
import { popularTools, newTools, specialTools } from "@/lib/tools"

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const lang = await getLocale(params)
  const { ui } = await getDictionary(lang)
  return { title: ui.homeTitle, description: ui.siteDescription, alternates: alternates(lang) }
}

export default async function Home({ params }: LangProps) {
  const lang = await getLocale(params)
  const dict = await getDictionary(lang)
  const t = dict.ui

  return (
    <main className="flex-1">
      <HeroSearch lang={lang} dict={dict} />
      <ToolSection lang={lang} dict={dict} title={t.specialTools} tools={specialTools} />
      <MyFavorites />
      <ToolSection lang={lang} dict={dict} title={t.popularTools} tools={popularTools} />
      <CategoryGrid lang={lang} dict={dict} />
      <ToolSection lang={lang} dict={dict} title={t.recentlyAdded} badge={t.newBadge} tools={newTools} />
      <WhyToolset dict={dict} />
    </main>
  )
}
