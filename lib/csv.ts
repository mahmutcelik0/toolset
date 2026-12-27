// CSV (RFC 4180) okuma ve yazma

export type Delimiter = "," | ";" | "\t" | "|"

/** İlk satırda tırnak dışında en sık geçen ayraç */
export function detectDelimiter(input: string): Delimiter {
  const counts: Record<Delimiter, number> = { ",": 0, ";": 0, "\t": 0, "|": 0 }
  let quoted = false
  for (const char of input) {
    if (char === '"') quoted = !quoted
    else if (!quoted && char === "\n") break
    else if (!quoted && char in counts) counts[char as Delimiter]++
  }
  return (Object.keys(counts) as Delimiter[]).reduce((best, d) => (counts[d] > counts[best] ? d : best), ",")
}

export function parseCsv(input: string, delimiter: Delimiter): string[][] {
  const text = input.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (text[i + 1] === '"') { cell += '"'; i++ }
      else quoted = false
    } else if (char === '"' && cell === "") quoted = true
    else if (char === delimiter) { row.push(cell); cell = "" }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else cell += char
  }
  if (quoted) throw new Error("unclosed-quote")
  if (cell !== "" || row.length) rows.push([...row, cell])
  // Boş satırlar atlanır
  return rows.filter((r) => r.length > 1 || r[0] !== "")
}

/** Başlık satırı anahtar olur. `typed` sayıları, true/false ve boş değerleri dönüştürür. */
export function csvToJson(input: string, delimiter: Delimiter, typed: boolean): Record<string, unknown>[] {
  const [header, ...rows] = parseCsv(input, delimiter)
  if (!header) return []
  const seen = new Map<string, number>()
  const keys = header.map((name, i) => {
    const key = name.trim() || `column${i + 1}`
    const count = (seen.get(key) ?? 0) + 1
    seen.set(key, count)
    return count > 1 ? `${key}_${count}` : key
  })
  const convert = (value: string) => {
    if (!typed) return value
    if (value === "") return null
    if (value === "true" || value === "false") return value === "true"
    // Baştaki sıfırlar (posta kodu, telefon) ve hassasiyeti aşan sayılar metin kalır
    const number = Number(value)
    return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value) && String(number) === value ? number : value
  }
  return rows.map((row) => Object.fromEntries(keys.map((key, i) => [key, convert(row[i] ?? "")])))
}

export function jsonToCsv(json: unknown, delimiter: Delimiter): string {
  const rows = Array.isArray(json) ? json : [json]
  if (!rows.every((r) => r !== null && typeof r === "object" && !Array.isArray(r))) throw new Error("not-objects")
  // İç içe nesneler "a.b" sütunlarına açılır
  const flatten = (value: object, prefix = ""): [string, unknown][] =>
    Object.entries(value).flatMap(([key, v]) => {
      const name = prefix ? `${prefix}.${key}` : key
      return v !== null && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length ? flatten(v, name) : [[name, v]]
    })
  const flat = (rows as object[]).map((row) => new Map(flatten(row)))
  const columns = [...new Set(flat.flatMap((row) => [...row.keys()]))]
  const cell = (value: unknown) => {
    const text = value === undefined || value === null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value)
    return text.includes(delimiter) || /["\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [columns, ...flat.map((row) => columns.map((c) => row.get(c)))].map((r) => r.map(cell).join(delimiter)).join("\n")
}
