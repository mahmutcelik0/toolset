export interface PageRef {
  file: number
  page: number
}

/** Sayfaları verilen sırayla tek belgede toplar */
export async function mergePages(files: Map<number, ArrayBuffer>, order: PageRef[]): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib")
  const output = await PDFDocument.create()
  const copies = new Map<string, Awaited<ReturnType<typeof output.copyPages>>[number]>()
  // Her dosyanın sayfaları tek seferde kopyalanır: ortak yazı tipi ve görseller çoğalmaz
  for (const file of new Set(order.map((ref) => ref.file))) {
    const input = await PDFDocument.load(files.get(file)!)
    const indices = order.filter((ref) => ref.file === file).map((ref) => ref.page)
    const pages = await output.copyPages(input, indices)
    pages.forEach((page, i) => copies.set(`${file}:${indices[i]}`, page))
  }
  for (const ref of order) output.addPage(copies.get(`${ref.file}:${ref.page}`)!)
  return output.save()
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}
