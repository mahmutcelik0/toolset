// Kriptografik rastgelelik (Web Crypto)

/** [0, max) aralığında yansız tam sayı */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) throw new RangeError("max")
  const limit = 0x100000000 - (0x100000000 % max)
  const buffer = new Uint32Array(1)
  do crypto.getRandomValues(buffer)
  while (buffer[0] >= limit)
  return buffer[0] % max
}

export const pick = <T>(items: ArrayLike<T>): T => items[randomInt(items.length)]

export function randomString(length: number, charset: string): string {
  const chars = [...new Set(charset)]
  if (chars.length === 0) return ""
  return Array.from({ length }, () => pick(chars)).join("")
}

export const CHARSETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?",
}

const SIMILAR = /[il1Lo0O]/g

/** Seçilen her kümeden en az bir karakter içerir */
export function generatePassword(length: number, sets: (keyof typeof CHARSETS)[], excludeSimilar = false) {
  const pools = sets.map((set) => (excludeSimilar ? CHARSETS[set].replace(SIMILAR, "") : CHARSETS[set]))
  if (pools.length === 0 || length < pools.length) return { password: "", bits: 0 }
  const all = pools.join("")
  const chars = [...pools.map((pool) => pick(pool)), ...Array.from({ length: length - pools.length }, () => pick(all))]
  // Fisher-Yates: zorunlu karakterler başta kalmasın
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return { password: chars.join(""), bits: Math.round(length * Math.log2(all.length)) }
}
