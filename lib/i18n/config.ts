// Yeni dil eklemek: 1) locales/en klasörünü locales/<kod> olarak kopyalayıp çevir
// 2) aşağıya bir satır ekle. Sayfalar, menü, sitemap ve hreflang otomatik güncellenir.
export const localeConfig = {
  en: { name: "English", dir: "ltr", ogLocale: "en_US" },
  tr: { name: "Türkçe", dir: "ltr", ogLocale: "tr_TR" },
} as const satisfies Record<string, { name: string; dir: "ltr" | "rtl"; ogLocale: string }>

export type Locale = keyof typeof localeConfig
export const locales = Object.keys(localeConfig) as Locale[]
export const defaultLocale: Locale = "en"

export const isLocale = (value: string): value is Locale => Object.hasOwn(localeConfig, value)

/** localePath("tr", "/json-formatter") -> "/tr/json-formatter" */
export const localePath = (lang: Locale, path = "") => `/${lang}${path === "/" ? "" : path}`

/** canonical + hreflang bağlantıları */
export const alternates = (lang: Locale, path = "") => ({
  canonical: localePath(lang, path),
  languages: {
    ...Object.fromEntries(locales.map((l) => [l, localePath(l, path)])),
    "x-default": localePath(defaultLocale, path),
  },
})
