// Her dilde çalışan metin yardımcıları (yalnızca Latin/Türkçe harflere bağlı değil)

/** Kelimeler; boşluk kullanmayan dillerde de (Japonca, Çince) ayrılır */
export function splitWords(text: string): string[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "word" })
  return Array.from(segmenter.segment(text))
    .filter((s) => s.isWordLike)
    .map((s) => s.segment)
}

const identifierWords = (text: string) => text.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)
const upperFirst = (word: string) => {
  const [first = "", ...rest] = word
  return first.toUpperCase() + rest.join("")
}

export const capitalizeWords = (text: string) => text.replace(/(?<![\p{L}\p{M}\p{N}'’])\p{L}/gu, (c) => c.toUpperCase())
export const sentenceCase = (text: string) =>
  text.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, lead, c) => lead + c.toUpperCase())
export const pascalCase = (text: string) => identifierWords(text).map((w) => upperFirst(w.toLowerCase())).join("")
export const camelCase = (text: string) => {
  const [first = "", ...rest] = identifierWords(text)
  return first.toLowerCase() + rest.map((w) => upperFirst(w.toLowerCase())).join("")
}
export const snakeCase = (text: string) => identifierWords(text).join("_").toLowerCase()
export const kebabCase = (text: string) => identifierWords(text).join("-").toLowerCase()
export const constantCase = (text: string) => identifierWords(text).join("_").toUpperCase()

/** Emoji ve birleşik karakterleri bozmadan ters çevirir */
export function reverseGraphemes(text: string): string {
  return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment)
    .reverse()
    .join("")
}
export const reverseEachWord = (text: string) => text.replace(/[\p{L}\p{M}\p{N}]+/gu, reverseGraphemes)
