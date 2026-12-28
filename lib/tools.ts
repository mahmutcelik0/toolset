export type ToolCategoryId =
  | "developer"
  | "pdf"
  | "image"
  | "convert"
  | "seo"
  | "security"
  | "text"
  | "ai"

export type ToolGroupId =
  | "json"
  | "regex"
  | "encoding"
  | "jwt"
  | "hash"
  | "uuid"
  | "text"
  | "datetime"
  | "api"
  | "network"
  | "sql"
  | "web"
  | "productivity"
  | "yaml"

export interface ToolCategory {
  id: ToolCategoryId
  emoji: string
  toolCount: number
}

export interface ToolGroup {
  id: ToolGroupId
  icon: string
}

export interface Tool {
  id: string
  href: string | null
  category: ToolCategoryId
  group: ToolGroupId | null
  icon: string
  popular?: boolean
  isNew?: boolean
  favorite?: boolean
  keywords: string[]
}

const categoryList: Omit<ToolCategory, "toolCount">[] = [
  { id: "developer", emoji: "👨‍💻" },
  { id: "pdf", emoji: "📄" },
  { id: "image", emoji: "🖼" },
  { id: "convert", emoji: "🔄" },
  { id: "seo", emoji: "📈" },
  { id: "security", emoji: "🔒" },
  { id: "text", emoji: "📝" },
  { id: "ai", emoji: "✨" },
]

export const groups: ToolGroup[] = [
  { id: "json", icon: "{}" },
  { id: "regex", icon: ".*" },
  { id: "encoding", icon: "🔤" },
  { id: "jwt", icon: "🔑" },
  { id: "hash", icon: "#" },
  { id: "uuid", icon: "🆔" },
  { id: "text", icon: "📝" },
  { id: "datetime", icon: "🕐" },
  { id: "api", icon: "🌐" },
  { id: "network", icon: "📡" },
  { id: "sql", icon: "🗄" },
  { id: "web", icon: "</>" },
  { id: "productivity", icon: "⚡" },
]

function tool(
  id: string,
  category: ToolCategoryId,
  group: ToolGroupId | null,
  icon: string,
  keywords: string[],
  extra: Partial<Pick<Tool, "href" | "popular" | "isNew" | "favorite">> = {}
): Tool {
  return { id, category, group, icon, keywords, href: null, ...extra }
}

export const tools: Tool[] = [
  // JSON
  tool("json-formatter", "developer", "json", "{}", ["json", "formatter", "validate", "beautify", "pretty"], { href: "/json-formatter", popular: true }),
  tool("json-minifier", "developer", "json", "{}", ["json", "minify", "compress", "compact", "minifier", "compressor"],{ href: "/json-minifier", popular: true }),
  tool("json-validator", "developer", "json", "✅", ["json", "validator", "validate", "syntax", "checker", "doğrulama"], { href: "/json-validator", popular: true }),
  tool("json-escape", "developer", "json", "🔒", ["json", "escape", "unescape", "special characters", "escape json", "unescape json"], { href: "/json-escape" }),
  tool("json-to-yaml", "developer", "json", "📄", ["json", "yaml", "convert", "transformer", "json to yaml", "yaml generator"], { href: "/json-to-yaml" }),
  tool("yaml-to-json", "developer", "json", "📄", ["yaml", "json", "convert", "transformer", "yaml to json", "json generator"], { href: "/yaml-to-json" }),
  tool("json-to-xml", "developer", "json", "🔖", ["json", "xml", "convert", "transformer", "json to xml", "xml generator"], { href: "/json-to-xml" }),
  tool("xml-to-json", "developer", "json", "🔖", ["xml", "json", "convert", "transformer", "xml to json", "json generator"], { href: "/xml-to-json" }),
  tool("json-diff-viewer", "developer", "json", "🔍", ["json", "diff", "compare", "viewer", "comparator", "fark"], { href: "/json-diff-viewer" }),
  tool("json-schema-validator", "developer", "json", "📋", ["json", "schema", "validate", "validator", "json schema", "doğrulama"], { href: "/json-schema-validator" }),

  // Regex
  tool("regex-tester", "developer", "regex", ".*", ["regex", "regular expression", "pattern", "test", "match"], { href: "/regex-tester", popular: true }),
  tool("regex-cheat-sheet", "developer", "regex", "📖", ["regex", "cheat sheet", "regular expression", "reference", "syntax"], { href: "/regex-cheat-sheet" }),
  tool("regex-generator", "developer", "regex", "⚡", ["regex", "generator", "create regex", "regex builder", "regular expression"], { href: "/regex-generator" }),
  tool("regex-replace-tester", "developer", "regex", "🔄", ["regex", "replace", "replace tester", "regex replace", "regular expression replace"], { href: "/regex-replace-tester" }),

  // Encoding
  tool("base64-encode", "developer", "encoding", "🔤", ["base64", "encode", "encoding"], { href: "/base64", favorite: true }),
  tool("base64-decode", "developer", "encoding", "🔤", ["base64", "decode", "decoding"], { href: "/base64", popular: true, favorite: true }),
  tool("url-encode", "developer", "encoding", "🔗", ["url", "encode", "url encode", "url encoder", "encoding"], { href: "/url-encode" }),
  tool("url-decode", "developer", "encoding", "🔓", ["url", "decode", "url decode", "url decoder", "decoding"], { href: "/url-decode" }),
  tool("html-encode", "developer", "encoding", "🔐", ["html", "encode", "html encode", "html encoder", "entities", "xss protection"], { href: "/html-encode" }),
  tool("html-decode", "developer", "encoding", "🔓", ["html", "decode", "html decode", "html decoder", "entities"], { href: "/html-decode" }),
  tool("unicode-encode", "developer", "encoding", "🔐", ["unicode", "encode", "unicode encode", "unicode encoder", "unicode converter"], { href: "/unicode-encode" }),
  tool("unicode-decode", "developer", "encoding", "🔓", ["unicode", "decode", "unicode decode", "unicode decoder", "unicode converter"], { href: "/unicode-decode" }),

  // JWT
  tool("jwt-decoder", "developer", "jwt", "🔑", ["jwt", "decoder", "jwt token", "json web token", "decode jwt", "jwt parser"], { href: "/jwt-decoder" }),
  tool("jwt-encoder", "developer", "jwt", "🔐", ["jwt", "encoder", "generate jwt", "jwt token", "json web token", "jwt generator"], { href: "/jwt-encoder" }),
  tool("jwt-expiry-checker", "developer", "jwt", "⏰", ["jwt", "expiry", "expiration", "checker", "jwt token", "expiry checker", "token expiry"], { href: "/jwt-expiry-checker" }),

  // Hash & Crypto (security category)
  tool("md5-generator", "developer", "hash", "🔐", ["md5", "generator", "hash", "md5 hash", "md5 encoder", "checksum"], { href: "/md5-generator" }),
  tool("sha1-generator", "developer", "hash", "🔐", ["sha1", "generator", "hash", "sha1 hash", "sha1 encoder", "checksum"], { href: "/sha1-generator" }),
  tool("sha256-generator", "developer", "hash", "🔐", ["sha256", "generator", "hash", "sha256 hash", "sha-256", "secure hash"], { href: "/sha256-generator", popular: true }),
  tool("sha512-generator", "developer", "hash", "🔐", ["sha512", "generator", "hash", "sha512 hash", "sha-512", "secure hash", "strong hash"], { href: "/sha512-generator" }),
  tool("bcrypt-generator", "developer", "hash", "🔐", ["bcrypt", "generator", "hash", "bcrypt hash", "password hash", "secure hash"], { href: "/bcrypt-generator" }),
  tool("hmac-generator", "developer", "hash", "🔐", ["hmac", "generator", "hash", "hmac hash", "message authentication", "hmac sha256", "hmac sha512"], { href: "/hmac-generator" }),

  // UUID
  tool("uuid-generator", "developer", "uuid", "🔢", ["uuid", "generator", "uuid v4", "unique id", "random id", "identifier"], { href: "/uuid-generator", popular: true }),
  tool("nano-id-generator", "developer", "uuid", "🔢", ["nano id", "nanoid", "generator", "unique id", "random id", "url friendly"], { href: "/nano-id-generator" }),

  // Text Utilities
  tool("case-converter", "text", "text", "🔤", ["case converter", "text converter", "lowercase", "uppercase", "title case", "camel case", "snake case", "kebab case"], { href: "/case-converter", popular: true }),
  tool("remove-duplicate-lines", "text", "text", "🧹", ["remove duplicate lines", "duplicate lines remover", "deduplicate", "unique lines", "text cleanup"], { href: "/remove-duplicate-lines" }),
  tool("sort-lines", "text", "text", "📊", ["sort lines", "line sorter", "alphabetical sort", "sort text", "shuffle lines"], { href: "/sort-lines" }),
  tool("reverse-text", "text", "text", "🔄", ["reverse text", "text reverser", "reverse string", "reverse words", "reverse lines"], { href: "/reverse-text" }),
  tool("text-diff", "text", "text", "📊", ["text diff", "compare text", "diff checker", "text comparison", "line diff", "word diff"], { href: "/text-diff" }),
  tool("word-counter", "text", "text", "📊", ["word counter", "kelime sayacı", "character counter", "word count", "text statistics"], { href: "/word-counter", popular: true }),
  tool("character-counter", "text", "text", "🔤", ["character counter", "karakter sayacı", "char counter", "text statistics", "character count"], { href: "/character-counter", popular: true }),

  // Date & Time
  tool("unix-timestamp-converter", "developer", "datetime", "⏱️", ["unix timestamp", "timestamp converter", "epoch converter", "timestamp to date", "unix time"], { href: "/unix-timestamp-converter", popular: true }),
  tool("timestamp-generator", "developer", "datetime", "⏱️", ["timestamp generator", "time generator", "unix timestamp", "iso timestamp", "date generator"], { href: "/timestamp-generator" }),
  tool("timezone-converter", "developer", "datetime", "🌍", ["timezone converter", "time converter", "time zone converter", "world clock", "time difference"], { href: "/timezone-converter" }),
  tool("date-difference-calculator", "developer", "datetime", "📅", ["date difference", "date calculator", "time difference", "days between dates", "date diff"], { href: "/date-difference-calculator" }),
  tool("cron-expression-parser", "developer", "datetime", "⏰", ["cron", "cron expression", "cron parser", "cron syntax", "cron generator", "scheduler"], { href: "/cron-expression-parser" }),
  tool("cron-generator", "developer", "datetime", "⚙️", ["cron generator", "cron expression generator", "cron maker", "schedule generator", "cron creator"], { href: "/cron-generator" }),

  // API Tools
  tool("http-header-viewer", "developer", "api", "📋", ["http header viewer", "header viewer", "http headers", "request headers", "response headers", "header checker"], { href: "/http-header-viewer" }),
  tool("user-agent-parser", "developer", "api", "🔍", ["user agent parser", "parse user agent", "user agent string", "browser detector", "device detector"], { href: "/user-agent-parser" }),
  tool("curl-generator", "developer", "api", "⚡", ["curl generator", "curl command generator", "curl maker", "http request generator", "api testing"], { href: "/curl-generator" }),
  tool("rest-request-builder", "developer", "api", "🚀", ["rest request builder", "rest api tester", "api tester", "rest client", "api test tool"], { href: "/rest-request-builder" }),
  tool("http-status-code-lookup", "developer", "api", "📊", ["http status code lookup", "status codes", "http status", "api debugging", "error codes"], { href: "/http-status-code-lookup" }),

  // Network
  // Kapalı: kullanılan API yalnızca http sunuyor. Yeni sağlayıcı seçilince bu satır, lib/pages.ts girdisi
  // ve app/[lang]/ip-address-lookup sayfası geri eklenir (bileşen: components/network/IpAddressLookup.tsx)
  // tool("ip-address-lookup", "developer", "network", "🌐", ["ip address lookup", "ip lookup", "ip sorgulama", "ip location", "find my ip"], { href: "/ip-address-lookup" }),
  tool("cidr-calculator", "developer", "network", "🔢", ["cidr calculator", "subnet calculator", "cidr hesaplama", "network calculator", "ip calculator"], { href: "/cidr-calculator" }),
  tool("subnet-calculator", "developer", "network", "🔢", ["subnet calculator", "subnet hesaplama", "alt ağ hesaplayıcı", "network calculator", "cidr hesaplama"], { href: "/subnet-calculator" }),
  tool("dns-lookup", "developer", "network", "🌐", ["dns lookup", "dns sorgulama", "dns query", "dns records", "dns checker"], { href: "/dns-lookup" }),
  tool("port-number-reference", "developer", "network", "🔌", ["port number reference", "port numbers", "tcp ports", "udp ports", "well-known ports"], { href: "/port-number-reference" }),

  // SQL
  tool("sql-formatter", "developer", "sql", "🗄", ["sql", "formatter", "beautify", "query"], { href: "/sql-formatter", favorite: true, isNew: true }),
  tool("sql-minifier", "developer", "sql", "🗄", ["sql", "minify", "compress"], { href: "/sql-minifier", isNew: true }),
  tool("sql-beautifier", "developer", "sql", "🗄", ["sql", "beautifier", "format", "indent"], { href: "/sql-formatter" }),

  // HTML/CSS/JS
  tool("html-formatter", "developer", "web", "</>", ["html", "formatter", "beautify"], { href: "/html-formatter", isNew: true }),
  tool("css-formatter", "developer", "web", "</>", ["css", "formatter", "beautify"], { href: "/css-formatter", isNew: true }),
  tool("js-formatter", "developer", "web", "</>", ["javascript", "js", "formatter", "beautify"], { href: "/js-formatter", isNew: true }),
  tool("css-minifier", "developer", "web", "</>", ["css", "minify", "compress"], { href: "/css-minifier" }),
  tool("js-minifier", "developer", "web", "</>", ["javascript", "js", "minify", "compress", "uglify"], { href: "/js-minifier", isNew: true }),
  tool("html-minifier", "developer", "web", "</>", ["html", "minify", "compress"], { href: "/html-minifier", isNew: true }),

  // Developer Productivity
  tool("lorem-ipsum", "developer", "productivity", "⚡", ["lorem", "ipsum", "placeholder", "text", "generator"], { href: "/lorem-ipsum", isNew: true }),
  tool("fake-data", "developer", "productivity", "⚡", ["fake", "data", "mock", "test", "generator"], { href: "/fake-data", isNew: true }),
  tool("random-string", "developer", "productivity", "⚡", ["random", "string", "generator", "password"], { href: "/random-string", isNew: true }),
  tool("password-generator", "developer", "productivity", "⚡", ["password", "generator", "secure", "strong"], { href: "/password-generator", isNew: true }),
  tool("qr-generator", "developer", "productivity", "⚡", ["qr", "code", "generator", "barcode", "url", "wifi", "vcard", "karekod"], { href: "/qr-generator", isNew: true }),
  tool("qr-reader", "developer", "productivity", "⚡", ["qr", "code", "reader", "decode", "scan"], { href: "/qr-reader", isNew: true }),

  // PDF Tools
  tool("image-to-pdf", "pdf", null, "📄", ["pdf", "image", "jpg", "png", "convert", "resim", "fotoğraf"], { href: "/image-to-pdf", isNew: true, popular: true }),
  tool("pdf-to-image", "pdf", null, "📄", ["pdf", "image", "jpg", "png", "convert", "resim"], { href: "/pdf-to-image", isNew: true }),
  tool("pdf-to-word", "pdf", null, "📄", ["pdf", "word", "docx", "convert"], { href: "/pdf-to-word", isNew: true, popular: true }),
  tool("word-to-pdf", "pdf", null, "📄", ["word", "pdf", "docx", "convert", "word to pdf"], { href: "/word-to-pdf", isNew: true, popular: true }),
  tool("pdf-editor", "pdf", null, "📄", ["pdf", "editor", "edit", "sign", "signature", "imza", "düzenle"], { href: "/pdf-editor", popular: true, isNew: true }),
  tool("pdf-merger", "pdf", null, "📄", ["pdf", "merge", "combine", "join"], { href: "/pdf-merger", isNew: true, popular: true }),
  tool("pdf-splitter", "pdf", null, "📄", ["pdf", "split", "extract", "pages"], { href: "/pdf-splitter", isNew: true }),
  tool("pdf-compressor", "pdf", null, "📄", ["pdf", "compress", "reduce", "size"], { href: "/pdf-compressor", isNew: true }),

  // Image Tools
  tool("image-compressor", "image", null, "🖼", ["image", "compress", "optimize", "reduce"], { href: "/image-compressor", isNew: true, popular: true }),
  tool("image-converter", "image", null, "🖼", ["image", "convert", "jpg", "png", "webp", "format", "resim", "dönüştür"], { href: "/image-converter", isNew: true }),
  tool("webp-converter", "image", null, "🖼", ["webp", "convert", "image", "png", "jpg"], { href: "/webp-converter", isNew: true }),
  tool("image-resizer", "image", null, "🖼", ["image", "resize", "scale", "dimensions"], { href: "/image-resizer", isNew: true }),

  // Converters
  tool("csv-to-json", "convert", null, "🔄", ["csv", "json", "convert"], { href: "/csv-to-json", isNew: true }),
  tool("json-to-csv", "convert", null, "🔄", ["json", "csv", "convert"], { href: "/json-to-csv", isNew: true }),

  // SEO Tools
  tool("meta-tag-generator", "seo", null, "📈", ["meta", "tag", "seo", "generator"], { href: "/meta-tag-generator", isNew: true }),
  tool("sitemap-generator", "seo", null, "📈", ["sitemap", "xml", "seo", "generator"], { href: "/sitemap-generator", isNew: true }),

  // app/[lang]/[tool] rotasındaki araçlar (lib/extra.ts)
  tool("slugify", "developer", "text", "🔗", ["slugify"], { href: "/slugify", isNew: true }),
  tool("text-to-binary", "developer", "encoding", "🔤", ["text", "to", "binary"], { href: "/text-to-binary", isNew: true }),
  tool("nato-alphabet", "developer", "text", "📝", ["nato", "alphabet"], { href: "/nato-alphabet", isNew: true }),
  tool("roman-numeral-converter", "developer", "productivity", "🔢", ["roman", "numeral", "converter"], { href: "/roman-numeral-converter", isNew: true }),
  tool("number-base-converter", "developer", "encoding", "🔢", ["number", "base", "converter"], { href: "/number-base-converter", isNew: true }),
  tool("color-converter", "developer", "productivity", "🎨", ["color", "converter"], { href: "/color-converter", isNew: true }),
  tool("url-parser", "developer", "api", "🌐", ["url", "parser"], { href: "/url-parser", isNew: true }),
  tool("chmod-calculator", "developer", "productivity", "🔐", ["chmod", "calculator"], { href: "/chmod-calculator", isNew: true }),
  tool("basic-auth-generator", "developer", "api", "🔑", ["basic", "auth", "generator"], { href: "/basic-auth-generator", isNew: true }),
  tool("text-encryption", "developer", "hash", "🔒", ["text", "encryption"], { href: "/text-encryption", isNew: true }),
  tool("markdown-to-html", "developer", "text", "📝", ["markdown", "to", "html"], { href: "/markdown-to-html", isNew: true }),
  tool("otp-generator", "developer", "hash", "⏱", ["otp", "generator"], { href: "/otp-generator", isNew: true }),
  tool("ulid-generator", "developer", "uuid", "🆔", ["ulid", "generator"], { href: "/ulid-generator", isNew: true }),
  tool("token-generator", "developer", "productivity", "🔑", ["token", "generator"], { href: "/token-generator", isNew: true }),
  tool("mac-address-generator", "developer", "network", "📡", ["mac", "address", "generator"], { href: "/mac-address-generator", isNew: true }),
  tool("random-port-generator", "developer", "network", "📡", ["random", "port", "generator"], { href: "/random-port-generator", isNew: true }),
  tool("rsa-key-generator", "developer", "hash", "🔐", ["rsa", "key", "generator"], { href: "/rsa-key-generator", isNew: true }),
  tool("file-hash-checker", "developer", "hash", "#", ["file", "hash", "checker"], { href: "/file-hash-checker", isNew: true }),
  tool("zip-creator", "convert", null, "🗜", ["zip", "creator"], { href: "/zip-creator", isNew: true }),
  tool("zip-extractor", "convert", null, "🗜", ["zip", "extractor"], { href: "/zip-extractor", isNew: true }),
  tool("crop-image", "image", null, "✂️", ["crop", "image"], { href: "/crop-image", isNew: true }),
  tool("rotate-image", "image", null, "🔄", ["rotate", "image"], { href: "/rotate-image", isNew: true }),
  tool("watermark-image", "image", null, "💧", ["watermark", "image"], { href: "/watermark-image", isNew: true }),
  tool("combine-images", "image", null, "🖼", ["combine", "images"], { href: "/combine-images", isNew: true }),
  tool("image-to-base64", "image", null, "🔤", ["image", "to", "base64"], { href: "/image-to-base64", isNew: true }),
  tool("image-color-picker", "image", null, "🎨", ["image", "color", "picker"], { href: "/image-color-picker", isNew: true }),
  tool("favicon-generator", "image", null, "⭐", ["favicon", "generator"], { href: "/favicon-generator", isNew: true }),
  tool("compress-image-to-100kb", "image", null, "🗜", ["compress", "image", "to", "100kb"], { href: "/compress-image-to-100kb", isNew: true }),
  tool("compress-image-to-200kb", "image", null, "🗜", ["compress", "image", "to", "200kb"], { href: "/compress-image-to-200kb", isNew: true }),
  tool("compress-image-to-500kb", "image", null, "🗜", ["compress", "image", "to", "500kb"], { href: "/compress-image-to-500kb", isNew: true }),
  tool("png-to-jpg", "image", null, "🔄", ["png", "to", "jpg"], { href: "/png-to-jpg", isNew: true }),
  tool("jpg-to-png", "image", null, "🔄", ["jpg", "to", "png"], { href: "/jpg-to-png", isNew: true }),
  tool("webp-to-jpg", "image", null, "🔄", ["webp", "to", "jpg"], { href: "/webp-to-jpg", isNew: true }),
  tool("webp-to-png", "image", null, "🔄", ["webp", "to", "png"], { href: "/webp-to-png", isNew: true }),
  tool("rotate-pdf", "pdf", null, "🔄", ["rotate", "pdf"], { href: "/rotate-pdf", isNew: true }),
  tool("delete-pdf-pages", "pdf", null, "🗑", ["delete", "pdf", "pages"], { href: "/delete-pdf-pages", isNew: true }),
  tool("pdf-page-numbers", "pdf", null, "🔢", ["pdf", "page", "numbers"], { href: "/pdf-page-numbers", isNew: true }),
  tool("watermark-pdf", "pdf", null, "💧", ["watermark", "pdf"], { href: "/watermark-pdf", isNew: true }),
  tool("pdf-to-text", "pdf", null, "📝", ["pdf", "to", "text"], { href: "/pdf-to-text", isNew: true }),
  tool("sign-pdf", "pdf", null, "✍️", ["sign", "pdf"], { href: "/sign-pdf", isNew: true }),
  tool("unit-converter", "convert", null, "📏", ["unit", "converter"], { href: "/unit-converter", isNew: true }),
  tool("heic-to-jpg", "image", null, "🔄", ["heic", "to", "jpg"], { href: "/heic-to-jpg", isNew: true }),
  tool("excel-to-csv", "convert", null, "🔄", ["excel", "to", "csv"], { href: "/excel-to-csv", isNew: true }),
  tool("csv-to-excel", "convert", null, "🔄", ["csv", "to", "excel"], { href: "/csv-to-excel", isNew: true }),
  tool("gif-maker", "image", null, "🖼", ["gif", "maker"], { href: "/gif-maker", isNew: true }),
  tool("extract-pdf-images", "pdf", null, "🖼", ["extract", "pdf", "images"], { href: "/extract-pdf-images", isNew: true }),
  tool("compare-pdf", "pdf", null, "📄", ["compare", "pdf"], { href: "/compare-pdf", isNew: true }),
  tool("protect-pdf", "pdf", null, "🔒", ["protect", "pdf"], { href: "/protect-pdf", isNew: true }),
  tool("unlock-pdf", "pdf", null, "🔒", ["unlock", "pdf"], { href: "/unlock-pdf", isNew: true }),
  tool("image-to-text", "image", null, "📝", ["ocr", "image", "text", "scan", "tarama", "metin"], { href: "/image-to-text", isNew: true }),

  // AI: ücretli API gerektirdiği için listelenmiyor
  // tool("ai-text-summarizer", "ai", null, "✨", ["ai", "summarize", "text", "summary"]),
  // tool("ai-code-explainer", "ai", null, "✨", ["ai", "code", "explain", "assistant"]),
]

// Yalnızca çalışan (href'i olan) araçlar sayılır ve öne çıkarılır
export const availableTools = tools.filter((t) => t.href)
export const TOTAL_TOOL_COUNT = new Set(availableTools.map((t) => t.href)).size

export const categories: ToolCategory[] = categoryList.map((c) => ({
  ...c,
  toolCount: availableTools.filter((t) => t.category === c.id).length,
}))
export const activeCategories = categories.filter((c) => c.toolCount > 0)

/** Aracı olan geliştirici grupları; ana sayfa, menü ve grup sayfaları bunu kullanır */
export const developerGroups = groups
  .map(({ id }) => ({ id, tools: availableTools.filter((t) => t.category === "developer" && t.group === id) }))
  .filter(({ tools }) => tools.length > 0)

export const popularTools = availableTools.filter((t) => t.popular)
// Ana sayfada yalnızca son eklenenlerden bir seçki gösterilir
const latestIds = ["image-to-pdf", "crop-image", "sign-pdf", "compress-image-to-100kb", "zip-creator", "pdf-to-text", "favicon-generator", "text-encryption"]
export const newTools = latestIds.map((id) => availableTools.find((t) => t.id === id)!)

// Ana sayfada "Özel Araçlar" bölümünde öne çıkarılır
export const specialTools = availableTools.filter((t) => t.id === "qr-generator" || t.id === "word-to-pdf" || t.id === "pdf-editor")

export const heroPopularIds = ["json-formatter", "regex-tester", "word-counter", "uuid-generator"] as const

export function getCategory(id: ToolCategoryId): ToolCategory | undefined {
  return categories.find((c) => c.id === id)
}

export function getGroup(id: ToolGroupId): ToolGroup | undefined {
  return groups.find((g) => g.id === id)
}

export function getToolsByCategory(categoryId: ToolCategoryId): Tool[] {
  return tools.filter((t) => t.category === categoryId)
}

export function getToolsByGroup(groupId: ToolGroupId): Tool[] {
  return tools.filter((t) => t.group === groupId)
}

export function getToolById(id: string): Tool | undefined {
  return tools.find((t) => t.id === id)
}

export type ToolTexts = Record<string, { name: string; description: string }>

function scoreTool(tool: Tool, q: string, texts: ToolTexts, lang: string): number {
  const name = texts[tool.id].name.toLocaleLowerCase(lang)
  const desc = texts[tool.id].description.toLocaleLowerCase(lang)

  if (name === q) return 100
  if (name.startsWith(q)) return 80
  if (name.includes(q)) return 60
  if (tool.keywords.some((k) => k === q)) return 55
  if (tool.keywords.some((k) => k.startsWith(q))) return 50
  if (tool.keywords.some((k) => k.includes(q))) return 40
  if (desc.includes(q)) return 20
  if (tool.group && tool.group.includes(q)) return 15
  return 0
}

export function searchTools(query: string, texts: ToolTexts, lang: string, limit = 12): Tool[] {
  const q = query.trim().toLocaleLowerCase(lang)
  if (!q) return []

  return tools
    .map((t) => ({ tool: t, score: scoreTool(t, q, texts, lang) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ tool }) => tool)
}

export function getRelatedTools(toolId: string, limit = 4): Tool[] {
  const current = getToolById(toolId)
  if (!current) return []

  const sameGroup = current.group
    ? tools.filter((t) => t.group === current.group && t.id !== toolId)
    : tools.filter((t) => t.category === current.category && t.id !== toolId)

  // Aynı sayfayı paylaşan kayıtlar (Base64, SQL) kendine veya iki kez bağlantı vermesin
  const seen = new Set([current.href])
  return sameGroup
    .filter((t) => !t.href || (!seen.has(t.href) && seen.add(t.href)))
    .slice(0, limit)
}
