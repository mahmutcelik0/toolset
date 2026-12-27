export const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;")

export interface MetaInput {
  title: string
  description: string
  url: string
  image: string
  siteName: string
  noindex: boolean
}

export function metaTags({ title, description, url, image, siteName, noindex }: MetaInput): string {
  const lines: string[] = []
  const meta = (attr: "name" | "property", key: string, value: string) => {
    if (value) lines.push(`<meta ${attr}="${key}" content="${escapeXml(value)}">`)
  }
  if (title) lines.push(`<title>${escapeXml(title)}</title>`)
  meta("name", "description", description)
  if (noindex) meta("name", "robots", "noindex, nofollow")
  if (url) lines.push(`<link rel="canonical" href="${escapeXml(url)}">`)
  meta("property", "og:type", "website")
  meta("property", "og:title", title)
  meta("property", "og:description", description)
  meta("property", "og:url", url)
  meta("property", "og:image", image)
  meta("property", "og:site_name", siteName)
  meta("name", "twitter:card", image ? "summary_large_image" : "summary")
  meta("name", "twitter:title", title)
  meta("name", "twitter:description", description)
  meta("name", "twitter:image", image)
  return lines.join("\n")
}

/** Geçerli http(s) adreslerinden sitemap üretir; geçersiz satırları ayrıca döndürür */
export function sitemapXml(input: string, lastmod: string) {
  const invalid: string[] = []
  const urls = new Set<string>()
  for (const line of input.split("\n").map((l) => l.trim()).filter(Boolean)) {
    try {
      const url = new URL(line)
      if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error()
      url.hash = ""
      urls.add(url.href)
    } catch {
      invalid.push(line)
    }
  }
  const entries = [...urls].map(
    (url) => `  <url>\n    <loc>${escapeXml(url)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n  </url>`
  )
  const xml = entries.length
    ? `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`
    : ""
  return { xml, count: urls.size, invalid }
}
