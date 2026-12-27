export type DiffPart = { type: "added" | "removed" | "unchanged"; content: string; lineNumber?: number }

/** En uzun ortak alt diziye göre fark */
export function diffSequence(a: string[], b: string[]): DiffPart[] {
  // Ortak baş ve son karşılaştırma tablosuna girmez
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++

  const left = a.slice(start, a.length - end)
  const right = b.slice(start, b.length - end)
  if (left.length * right.length > 4_000_000) throw new Error("Input is too large to compare")

  const table = Array.from({ length: left.length + 1 }, () => new Uint32Array(right.length + 1))
  for (let i = left.length - 1; i >= 0; i--)
    for (let j = right.length - 1; j >= 0; j--)
      table[i][j] = left[i] === right[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])

  const result: DiffPart[] = []
  let oldLine = 1
  let newLine = 1
  const same = (content: string) => (result.push({ type: "unchanged", content, lineNumber: newLine++ }), oldLine++)
  const removed = (content: string) => result.push({ type: "removed", content, lineNumber: oldLine++ })
  const added = (content: string) => result.push({ type: "added", content, lineNumber: newLine++ })

  a.slice(0, start).forEach(same)
  let i = 0
  let j = 0
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      same(left[i])
      i++
      j++
    } else if (i < left.length && (j === right.length || table[i + 1][j] >= table[i][j + 1])) removed(left[i++])
    else added(right[j++])
  }
  a.slice(a.length - end).forEach(same)
  return result
}
