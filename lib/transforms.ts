// Metin giren, metin çıkan araçların saf mantığı. Geçersiz girişte Error fırlatır.
import { marked } from "marked"

export type TransformKind =
  | "slug" | "binary" | "nato" | "roman" | "base" | "color" | "url" | "chmod" | "basicAuth" | "encrypt" | "markdown" | "totp"

export interface Options {
  decode?: boolean
  password?: string
  now?: number
}

const lines = (text: string, fn: (line: string) => string) => text.split(/\r?\n/).map(fn).join("\n")
const fail = () => {
  throw new Error("invalid")
}

export const slugify = (text: string) =>
  lines(text, (line) =>
    line.replace(/ı/g, "i").replace(/ß/g, "ss").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "")
  )

export function toBinary(text: string) {
  return [...new TextEncoder().encode(text)].map((byte) => byte.toString(2).padStart(8, "0")).join(" ")
}

export function fromBinary(text: string) {
  const bits = text.replace(/\s+/g, "")
  if (!/^([01]{8})+$/.test(bits)) fail()
  const bytes = Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b, 2))
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
}

const NATO = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split(" ")

export const nato = (text: string) =>
  lines(text, (line) => [...line].map((c) => (/[a-z]/i.test(c) ? NATO[c.toUpperCase().charCodeAt(0) - 65] : c === " " ? "/" : c)).join(" "))

const ROMAN: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]

/** Sayıyı Roma rakamına, Roma rakamını sayıya çevirir (1–3999) */
export function roman(input: string): string {
  const value = input.trim().toUpperCase()
  if (/^\d+$/.test(value)) {
    let n = Number(value)
    if (n < 1 || n > 3999) fail()
    let out = ""
    for (const [size, symbol] of ROMAN) while (n >= size) { out += symbol; n -= size }
    return out
  }
  if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(value) || !value) fail()
  let rest = value
  let total = 0
  for (const [size, symbol] of ROMAN) while (rest.startsWith(symbol)) { total += size; rest = rest.slice(symbol.length) }
  return String(total)
}

export function numberBases(input: string) {
  const value = input.trim().replace(/_/g, "").toLowerCase()
  if (!/^(0x[0-9a-f]+|0b[01]+|0o[0-7]+|\d+)$/.test(value)) fail()
  const n = BigInt(value)
  return `DEC: ${n}\nHEX: 0x${n.toString(16).toUpperCase()}\nOCT: 0o${n.toString(8)}\nBIN: 0b${n.toString(2)}`
}

function parseColor(input: string): [number, number, number] {
  const value = input.trim().toLowerCase()
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(value)?.[1]
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number]
  }
  const parts = value.match(/[\d.]+/g)?.map(Number) ?? []
  if (parts.length !== 3) fail()
  if (value.startsWith("rgb")) {
    if (parts.some((p) => p > 255)) fail()
    return parts.map(Math.round) as [number, number, number]
  }
  if (!value.startsWith("hsl")) fail()
  const [h, s, l] = [parts[0] % 360, parts[1] / 100, parts[2] / 100]
  if (s > 1 || l > 1) fail()
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
  }
  return [f(0), f(8), f(4)]
}

export function colorFormats([r, g, b]: [number, number, number]) {
  const [max, min] = [Math.max(r, g, b) / 255, Math.min(r, g, b) / 255]
  const l = (max + min) / 2
  const d = max - min
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const h = !d ? 0 : max === rn ? ((gn - bn) / d + 6) % 6 : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4
  const hex = "#" + [r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")
  return `HEX: ${hex}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${Math.round(h * 60)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
}

export const convertColor = (input: string) => colorFormats(parseColor(input))

export function parseUrl(input: string) {
  const url = new URL(input.trim())
  const rows: [string, string][] = [["protocol", url.protocol], ["username", url.username], ["password", url.password], ["hostname", url.hostname], ["port", url.port], ["path", url.pathname], ["query", url.search], ["hash", url.hash]]
  const params = [...url.searchParams].map(([key, value]) => `  ${key} = ${value}`)
  return [...rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`), ...(params.length ? ["params:", ...params] : [])].join("\n")
}

export function chmod(input: string) {
  const value = input.trim()
  if (/^[0-7]{3}$/.test(value)) {
    const symbolic = [...value].map((d) => ["r", "w", "x"].map((c, i) => (Number(d) & (4 >> i) ? c : "-")).join("")).join("")
    return `${symbolic}\nchmod ${value} file`
  }
  if (!/^([r-][w-][x-]){3}$/.test(value)) fail()
  const octal = value.match(/.{3}/g)!.map((part) => [...part].reduce((sum, c, i) => sum + (c === "-" ? 0 : 4 >> i), 0)).join("")
  return `${octal}\nchmod ${octal} file`
}

const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
const fromBase64 = (text: string) => Uint8Array.from(atob(text.trim()), (c) => c.charCodeAt(0))

export function basicAuth(input: string) {
  if (!input.includes(":")) fail()
  return `Authorization: Basic ${toBase64(new TextEncoder().encode(input))}`
}

async function aesKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"])
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 200_000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"])
}

/** Çıktı: base64(salt 16 bayt | iv 12 bayt | şifreli veri) */
export async function encrypt(text: string, password: string) {
  if (!password) fail()
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(password, salt), new TextEncoder().encode(text)))
  return toBase64(new Uint8Array([...salt, ...iv, ...data]))
}

export async function decrypt(text: string, password: string) {
  const bytes = fromBase64(text)
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, await aesKey(password, bytes.slice(0, 16)), bytes.slice(28))
  return new TextDecoder().decode(data)
}

/** RFC 6238: 30 saniyelik, 6 haneli kod */
export async function totp(secret: string, now = Date.now(), digits = 6) {
  const clean = secret.replace(/[\s-]/g, "").replace(/=+$/, "").toUpperCase()
  if (!/^[A-Z2-7]{8,}$/.test(clean)) fail()
  const bits = [...clean].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("")
  const keyBytes = Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b, 2))
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"])
  const counter = new DataView(new ArrayBuffer(8))
  counter.setBigUint64(0, BigInt(Math.floor(now / 30_000)))
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter.buffer))
  const at = mac[19] & 0xf
  const code = (new DataView(mac.buffer).getUint32(at) & 0x7fffffff) % 10 ** digits
  return String(code).padStart(digits, "0")
}

export async function transform(kind: TransformKind, input: string, options: Options = {}): Promise<string> {
  switch (kind) {
    case "slug": return slugify(input)
    case "binary": return options.decode ? fromBinary(input) : toBinary(input)
    case "nato": return nato(input)
    case "roman": return roman(input)
    case "base": return numberBases(input)
    case "color": return convertColor(input)
    case "url": return parseUrl(input)
    case "chmod": return chmod(input)
    case "basicAuth": return basicAuth(input.trim())
    case "encrypt": return options.decode ? decrypt(input, options.password ?? "") : encrypt(input, options.password ?? "")
    case "markdown": return (await marked.parse(input)).trim()
    case "totp": return totp(input, options.now)
  }
}
