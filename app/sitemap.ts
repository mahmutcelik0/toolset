import type { MetadataRoute } from "next"
import { alternates, localePath, locales } from "@/lib/i18n/config"
import { INFO_PAGES, SITE_URL } from "@/lib/site"
import { activeCategories, availableTools, developerGroups } from "@/lib/tools"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = new Set([
    "",
    ...INFO_PAGES.map((slug) => `/${slug}`),
    ...activeCategories.map((c) => `/category/${c.id}`),
    ...developerGroups.map((g) => `/category/developer/${g.id}`),
    ...availableTools.map((t) => t.href!),
  ])

  return [...paths].flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(alternates("en", path).languages).map(([l, url]) => [l, `${SITE_URL}${url}`])
    )
    return locales.map((lang) => ({ url: `${SITE_URL}${localePath(lang, path)}`, alternates: { languages } }))
  })
}
