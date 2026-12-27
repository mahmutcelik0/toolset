// Sıkıştırmasız ZIP: görseller zaten sıkıştırılmış olduğundan ek kütüphaneye gerek yok

const TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of data) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** Aynı adlı dosyalar arşivde birbirini ezmesin */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>()
  return names.map((name) => {
    const dot = name.lastIndexOf(".")
    const [base, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""]
    let next = name
    for (let i = 2; used.has(next.toLowerCase()); i++) next = `${base}-${i}${ext}`
    used.add(next.toLowerCase())
    return next
  })
}

export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const names = uniqueNames(files.map((file) => file.name))
  const parts: Uint8Array[] = []
  const directory: Uint8Array[] = []
  let offset = 0

  // 0x0800: dosya adları UTF-8
  const header = (signature: number, size: number, fields: [number, number, 2 | 4][]) => {
    const bytes = new Uint8Array(size)
    const view = new DataView(bytes.buffer)
    view.setUint32(0, signature, true)
    for (const [at, value, width] of fields) {
      if (width === 2) view.setUint16(at, value, true)
      else view.setUint32(at, value, true)
    }
    return bytes
  }

  files.forEach(({ data }, i) => {
    const name = encoder.encode(names[i])
    const crc = crc32(data)
    const local = header(0x04034b50, 30, [[4, 20, 2], [6, 0x0800, 2], [12, 0x21, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, name.length, 2]])
    directory.push(header(0x02014b50, 46, [[4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [14, 0x21, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, name.length, 2], [42, offset, 4]]), name)
    parts.push(local, name, data)
    offset += local.length + name.length + data.length
  })

  const size = directory.reduce((sum, part) => sum + part.length, 0)
  const end = header(0x06054b50, 22, [[8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, offset, 4]])
  const all = [...parts, ...directory, end]
  const output = new Uint8Array(offset + size + end.length)
  let at = 0
  for (const part of all) {
    output.set(part, at)
    at += part.length
  }
  return output
}

export interface Entry {
  name: string
  size: number
  read: () => Promise<Uint8Array<ArrayBuffer>>
}

/** ZIP içindekileri listeler; "stored" ve "deflate" desteklenir. Geçersiz ya da parolalı arşivde Error */
export function unzip(data: Uint8Array<ArrayBuffer>): Entry[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let end = data.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error("invalid")
  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  const entries: Entry[] = []
  for (let i = 0; i < count; i++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error("invalid")
    if (view.getUint16(at + 8, true) & 1) throw new Error("encrypted")
    const method = view.getUint16(at + 10, true)
    const packed = view.getUint32(at + 20, true)
    const size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = new TextDecoder().decode(data.subarray(at + 46, at + 46 + nameLength))
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
    if (name.endsWith("/")) continue
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const body = data.subarray(start, start + packed)
    entries.push({
      name,
      size,
      read: async () => {
        if (method === 0) return new Uint8Array(body)
        if (method !== 8) throw new Error("method")
        const stream = new Blob([body]).stream().pipeThrough(new DecompressionStream("deflate-raw"))
        return new Uint8Array(await new Response(stream).arrayBuffer())
      },
    })
  }
  return entries
}
