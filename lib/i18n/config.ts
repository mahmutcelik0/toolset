// Yeni dil eklemek: 1) locales/en klasörünü locales/<kod> olarak kopyalayıp çevir
// 2) aşağıya bir satır ekle. Sayfalar, menü, sitemap ve hreflang otomatik güncellenir.
import type { FlagCode } from "@/components/Flag"

export const localeConfig = {
  en: { name: "English", hreflang: ["en", "en-SG"], flag: "gb", dir: "ltr", ogLocale: "en_US" },
  tr: { name: "Türkçe", hreflang: ["tr"], flag: "tr", dir: "ltr", ogLocale: "tr_TR" },
  es: { name: "Español", hreflang: ["es", "es-EC"], flag: "es", dir: "ltr", ogLocale: "es_ES" },
  fr: { name: "Français", hreflang: ["fr"], flag: "fr", dir: "ltr", ogLocale: "fr_FR" },
  de: { name: "Deutsch", hreflang: ["de"], flag: "de", dir: "ltr", ogLocale: "de_DE" },
  it: { name: "Italiano", hreflang: ["it"], flag: "it", dir: "ltr", ogLocale: "it_IT" },
  nl: { name: "Nederlands", hreflang: ["nl"], flag: "nl", dir: "ltr", ogLocale: "nl_NL" },
  ru: { name: "Русский", hreflang: ["ru"], flag: "ru", dir: "ltr", ogLocale: "ru_RU" },
  zh: { name: "简体中文", hreflang: ["zh-Hans", "zh-SG"], flag: "cn", dir: "ltr", ogLocale: "zh_CN" },
  "zh-hk": { name: "繁體中文（香港）", hreflang: ["zh-Hant-HK", "zh-Hant"], flag: "hk", dir: "ltr", ogLocale: "zh_HK" },
  ja: { name: "日本語", hreflang: ["ja"], flag: "jp", dir: "ltr", ogLocale: "ja_JP" },
} as const satisfies Record<string, { name: string; hreflang: readonly [string, ...string[]]; flag: FlagCode; dir: "ltr" | "rtl"; ogLocale: string }>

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
    // Bir sayfa birden çok ülkeyi hedefleyebilir (ör. İspanyolca, Ekvador için de geçerli)
    ...Object.fromEntries(locales.flatMap((l) => localeConfig[l].hreflang.map((code) => [code, localePath(l, path)]))),
    "x-default": localePath(defaultLocale, path),
  },
})
