/** Metni bir JSON string'inin içine yapıştırılabilir hale getirir (dış tırnaklar olmadan) */
export function escapeJsonString(input: string): string {
  return JSON.stringify(input).slice(1, -1)
}

/** Kaçışlı metni (tırnaklı veya tırnaksız) geri çevirir; sonuç JSON ise biçimlendirir */
export function unescapeJsonString(input: string): string {
  const trimmed = input.trim()
  const quoted = trimmed.length > 1 && trimmed.startsWith('"') && trimmed.endsWith('"')
  const text: string = JSON.parse(quoted ? trimmed : `"${trimmed}"`)
  try {
    const parsed = JSON.parse(text)
    if (parsed && typeof parsed === "object") return JSON.stringify(parsed, null, 2)
  } catch {}
  return text
}
