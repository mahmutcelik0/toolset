// Yalnızca sunucu bileşenlerinden import edin: tarayıcıya sadece gereken parça prop ile gider.
import { cache } from "react"
import { defaultLocale, type Locale } from "./config"
import type ui from "./locales/en/ui.json"
import type tools from "./locales/en/tools.json"
import type pages from "./locales/en/pages.json"
import type components from "./locales/en/components.json"
import type content from "./locales/en/content.json"
import type legal from "./locales/en/legal.json"

export interface Dictionary {
  ui: typeof ui
  tools: typeof tools
  pages: typeof pages
  components: typeof components
  content: typeof content
  legal: typeof legal
}

/** Çevrilmemiş anahtarlar İngilizce kalır, böylece yarım çeviri siteyi bozmaz. */
function withFallback<T>(base: T, override: unknown): T {
  // Diziler (adımlar, sorular) bütün olarak değiştirilir
  if (typeof base !== "object" || base === null || Array.isArray(base)) return (override as T) ?? base
  const source = (override ?? {}) as Record<string, unknown>
  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => [key, withFallback(value, source[key])])
  ) as T
}

async function load(lang: Locale): Promise<Dictionary> {
  const [ui, tools, pages, components, content, legal] = await Promise.all(
    ["ui", "tools", "pages", "components", "content", "legal"].map(
      async (name) => (await import(`./locales/${lang}/${name}.json`)).default
    )
  )
  return { ui, tools, pages, components, content, legal }
}

export const getDictionary = cache(async (lang: Locale): Promise<Dictionary> => {
  const base = await load(defaultLocale)
  return lang === defaultLocale ? base : withFallback(base, await load(lang))
})
