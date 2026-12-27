export type JwtAlgorithm = "HS256" | "HS384" | "HS512"

export function base64Url(bytes: Uint8Array): string {
  let binary = ""
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

/** `header.payload` metnini imzalar; hash, seçilen algoritmaya göre değişir */
export async function signHmacJwt(data: string, secret: string, algorithm: string): Promise<string> {
  const encoder = new TextEncoder()
  const hash = algorithm.replace("HS", "SHA-")
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash }, false, ["sign"])
  return base64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data))))
}
