// Küçültücüler. Dize ve yorum sınırlarını bozmadan yalnızca güvenli boşlukları atar.

/** SQL: yorumları ve fazla boşlukları atar; tırnaklı metinlere dokunmaz */
export function minifySql(input: string): string {
  const tokens = input.match(
    /'(?:''|\\.|[^'\\])*'?|"(?:""|[^"])*"?|`[^`]*`?|\[[^\]\n]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|\s+|[^'"`[\-/\s]+|[\s\S]/g
  ) ?? []
  let out = ""
  let space = false
  for (const token of tokens) {
    // Optimizer ipuçları (/*+ ... */) ve MySQL /*! ... */ yorum değil talimattır
    if (/^\s+$/.test(token) || token.startsWith("--") || (token.startsWith("/*") && !/^\/\*[!+]/.test(token))) {
      space = true
      continue
    }
    if (space && out && !/[(,;=]$/.test(out) && !/^[),;=(]/.test(token)) out += " "
    out += token
    space = false
  }
  return out
}

const BLOCK_TAGS = new Set(
  "address article aside base blockquote body br canvas caption col colgroup dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html li link main meta nav noscript ol optgroup option p script section source style summary table tbody td template tfoot th thead title tr track ul !doctype".split(" ")
)

const tagName = (token: string) => /^<\/?\s*([!a-zA-Z0-9-]+)/.exec(token)?.[1].toLowerCase() ?? ""

/**
 * HTML: yorumları atar, boşlukları tek boşluğa indirir. Satır içi öğeler arasındaki boşluk
 * görünümü etkilediği için yalnızca blok etiketlerin yanındaki boşluk silinir.
 * pre, textarea, script ve style içerikleri aynen kalır.
 */
export function minifyHtml(input: string): string {
  const pattern = /<!--[\s\S]*?(?:-->|$)|<(pre|textarea|script|style)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?(?:<\/\1\s*>|$)|<\/?[!a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</g
  const tokens = (input.match(pattern) ?? []).filter((t) => !t.startsWith("<!--") || t.startsWith("<!--[if"))

  // Etiket içindeki boşluklar: tırnaklı değerler korunur
  const compactTag = (tag: string) =>
    tag.replace(/("[^"]*"|'[^']*')|\s+/g, (_, quoted) => quoted ?? " ").replace(/ (\/?>)$/, "$1")

  return tokens
    .map((token, i) => {
      if (/^<(pre|textarea|script|style)\b/i.test(token)) {
        const open = /^<(?:"[^"]*"|'[^']*'|[^'">])*>/.exec(token)![0]
        return compactTag(open) + token.slice(open.length)
      }
      if (token.startsWith("<!--")) return token
      if (token.startsWith("<") && token.length > 1) return compactTag(token)

      let text = token.replace(/[ \t\r\n\f]+/g, " ")
      const previous = tokens[i - 1]
      const next = tokens[i + 1]
      if (text.startsWith(" ") && (!previous || BLOCK_TAGS.has(tagName(previous)))) text = text.slice(1)
      if (text.endsWith(" ") && (!next || BLOCK_TAGS.has(tagName(next)))) text = text.slice(0, -1)
      return text
    })
    .join("")
}
