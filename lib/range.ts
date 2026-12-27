/** "1-3, 5, 8-" biçimindeki sayfa aralığını 0 tabanlı sayfa sırasına çevirir; geçersizse null */
export function parsePageRange(input: string, pageCount: number): number[] | null {
  const pages: number[] = []
  for (const part of input.split(",").map((p) => p.trim()).filter(Boolean)) {
    const match = /^(\d+)(\s*-\s*(\d*))?$/.exec(part)
    if (!match) return null
    const from = Number(match[1])
    const to = match[2] === undefined ? from : match[3] ? Number(match[3]) : pageCount
    if (from < 1 || to > pageCount || from > to) return null
    for (let page = from; page <= to; page++) pages.push(page - 1)
  }
  return pages.length ? pages : null
}
