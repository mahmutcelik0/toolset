export type GeneratorKind = "ulid" | "token" | "mac" | "port" | "rsa"

const random = (length: number) => crypto.getRandomValues(new Uint8Array(length))
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"

export function ulid(now = Date.now()) {
  let time = ""
  for (let i = 0, t = now; i < 10; i++, t = Math.floor(t / 32)) time = CROCKFORD[t % 32] + time
  return time + Array.from(random(16), (b) => CROCKFORD[b % 32]).join("")
}

export const token = (bytes = 32) => hex(random(bytes))

/** Yerel olarak yönetilen, tekil (unicast) MAC adresi */
export function mac() {
  const bytes = random(6)
  bytes[0] = (bytes[0] | 2) & 0xfe
  return Array.from(bytes, (b) => hex(new Uint8Array([b]))).join(":")
}

export const port = () => 1024 + (crypto.getRandomValues(new Uint32Array(1))[0] % 64512)

export function pem(label: string, data: ArrayBuffer) {
  const body = btoa(Array.from(new Uint8Array(data), (b) => String.fromCharCode(b)).join(""))
  return `-----BEGIN ${label}-----\n${body.match(/.{1,64}/g)!.join("\n")}\n-----END ${label}-----`
}

async function rsa(bits: number) {
  const pair = await crypto.subtle.generateKey({ name: "RSA-OAEP", modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["encrypt", "decrypt"])
  const [publicKey, privateKey] = await Promise.all([crypto.subtle.exportKey("spki", pair.publicKey), crypto.subtle.exportKey("pkcs8", pair.privateKey)])
  return `${pem("PUBLIC KEY", publicKey)}\n\n${pem("PRIVATE KEY", privateKey)}`
}

export async function generate(kind: GeneratorKind, count: number, bits: number): Promise<string> {
  if (kind === "rsa") return rsa(bits)
  const one = { ulid: () => ulid(), token: () => token(), mac, port: () => String(port()) }[kind]
  return Array.from({ length: count }, one).join("\n")
}
