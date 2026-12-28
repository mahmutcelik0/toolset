// Bırakılan dosyaya ya da yapıştırılan metne uyan araç sayfaları (en olası önce)

export function toolsForFiles(files: { name: string; type: string }[]): string[] {
  if (!files.length) return []
  const all = (test: (file: { name: string; type: string }) => boolean) => files.every(test)
  if (all((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name)))
    return files.length > 1 ? ["pdf-merger", ...(files.length === 2 ? ["compare-pdf"] : [])] : ["pdf-editor", "pdf-compressor", "pdf-splitter", "pdf-to-image", "pdf-to-word", "pdf-merger", "sign-pdf", "rotate-pdf", "delete-pdf-pages", "pdf-page-numbers", "watermark-pdf", "pdf-to-text", "protect-pdf", "unlock-pdf", "extract-pdf-images", "image-to-text"]
  if (all((f) => /\.docx$/i.test(f.name))) return files.length > 1 ? ["zip-creator"] : ["word-to-pdf", "zip-creator"]
  if (all((f) => /\.(heic|heif)$/i.test(f.name))) return ["heic-to-jpg"]
  if (all((f) => /\.xlsx$/i.test(f.name))) return files.length > 1 ? ["zip-creator"] : ["excel-to-csv", "zip-creator"]
  if (all((f) => f.type.startsWith("image/")))
    return files.length > 1 ? ["image-to-pdf", "image-converter", "combine-images", "gif-maker"] : ["image-compressor", "image-converter", "image-resizer", "image-to-pdf", "crop-image", "rotate-image", "watermark-image", "compress-image-to-100kb", "favicon-generator", "image-color-picker", "image-to-base64", "image-to-text", "qr-reader"]
  if (all((f) => /\.zip$/i.test(f.name))) return files.length > 1 ? ["zip-creator"] : ["zip-extractor", "file-hash-checker"]
  return ["zip-creator", "file-hash-checker"]
}

export const isTextFile = (file: { name: string; type: string }) =>
  file.type.startsWith("text/") || /\.(txt|json|csv|tsv|xml|ya?ml|sql|html?|css|js|md)$/i.test(file.name)

function isJson(text: string) {
  if (!/^[[{]/.test(text)) return false
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

export function toolsForText(input: string): string[] {
  const text = input.trim()
  if (!text) return []
  if (/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(text)) return ["jwt-decoder", "jwt-expiry-checker"]
  if (isJson(text)) return ["json-formatter", "json-to-yaml", "json-to-csv", "json-minifier", "json-to-xml"]
  if (/^(\d{10}|\d{13})$/.test(text)) return ["unix-timestamp-converter"]
  if (/^https?:\/\/\S+$/i.test(text)) return ["qr-generator", "url-parser", ...(/%[0-9a-f]{2}/i.test(text) ? ["url-decode"] : ["url-encode"])]
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text)) return ["color-converter"]
  if (/^#{1,6} \S/.test(text)) return ["markdown-to-html", "word-counter"]
  if (/^<(!doctype html|html)\b/i.test(text)) return ["html-formatter", "html-minifier"]
  if (/^<[?a-z!]/i.test(text) && text.endsWith(">")) return ["xml-to-json", "html-formatter"]
  if (/^(select|insert|update|delete|create|with)\b[\s\S]+\b(from|into|set|table|as)\b/i.test(text)) return ["sql-formatter", "sql-minifier"]
  // Uzunluk ve karışık harf şartı, düz kelimelerin Base64 sanılmasını önler
  if (text.length >= 16 && text.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(text) && /[a-z]/.test(text) && /[A-Z0-9]/.test(text)) return ["base64"]
  const lines = text.split(/\r?\n/)
  const commas = lines[0].split(",").length
  if (lines.length > 1 && commas > 1 && lines.every((line) => line.split(",").length === commas)) return ["csv-to-json", "csv-to-excel"]
  return ["word-counter", "case-converter", "qr-generator", "slugify", "text-encryption", ...(lines.length > 1 ? ["sort-lines", "remove-duplicate-lines"] : [])]
}
