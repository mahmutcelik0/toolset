// Ekranda görünen (döndürülmüş) sayfa koordinatını PDF koordinatına çevirir

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** vx, vy: görünen sayfanın sol üst köşesinden punto cinsinden uzaklık. rotation: 0, 90, 180, 270 */
export function toPdfPoint(box: Box, rotation: number, vx: number, vy: number): { x: number; y: number } {
  switch (rotation) {
    case 90:
      return { x: box.x + vy, y: box.y + vx }
    case 180:
      return { x: box.x + box.width - vx, y: box.y + vy }
    case 270:
      return { x: box.x + box.width - vy, y: box.y + box.height - vx }
    default:
      return { x: box.x + vx, y: box.y + box.height - vy }
  }
}

export interface Item {
  id: number
  page: number
  src: string
  x: number
  y: number
  width: number
  height: number
}

export interface PageState {
  index: number
  rotation: number
}

export async function savePdf(source: ArrayBuffer, pages: PageState[], items: Item[]): Promise<Blob> {
  const { PDFDocument, degrees } = await import("pdf-lib")
  const original = await PDFDocument.load(source)
  // Sayfa silindiyse yeni belgeye kopyalanır: silinen içerik dosyada kalmaz
  const deleted = pages.length !== original.getPageCount()
  const output = deleted ? await PDFDocument.create() : original
  const targets = deleted ? await output.copyPages(original, pages.map((p) => p.index)) : original.getPages()
  if (deleted) targets.forEach((page) => output.addPage(page))

  for (const [i, state] of pages.entries()) {
    const page = targets[i]
    page.setRotation(degrees(state.rotation))
    for (const item of items.filter((it) => it.page === state.index)) {
      const image = item.src.startsWith("data:image/jpeg") ? await output.embedJpg(item.src) : await output.embedPng(item.src)
      // Görsel sol alt köşesinden yerleştirilir ve sayfayla birlikte dik görünecek şekilde döndürülür
      const anchor = toPdfPoint(page.getCropBox(), state.rotation, item.x, item.y + item.height)
      page.drawImage(image, { ...anchor, width: item.width, height: item.height, rotate: degrees(state.rotation) })
    }
  }
  return new Blob([new Uint8Array(await output.save())], { type: "application/pdf" })
}

/** Kâğıt zeminini saydam yapar (RGBA dizisini yerinde değiştirir). Fotoğrafta beyaz çoğu zaman gridir. */
export function removeBackground(data: Uint8ClampedArray) {
  const brightness = (i: number) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  const histogram = new Array<number>(256).fill(0)
  let total = 0
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    histogram[Math.round(brightness(i))]++
    total++
  }
  // Zemin parlaklığı: imza küçük yer kapladığı için piksellerin ortancası
  let paper = 0
  for (let seen = 0; paper < 255 && (seen += histogram[paper]) < total / 2; paper++);
  const clear = paper * 0.85
  const solid = paper * 0.6
  for (let i = 0; i < data.length; i += 4) {
    const alpha = Math.min(1, Math.max(0, (clear - brightness(i)) / (clear - solid || 1)))
    data[i + 3] = Math.round(data[i + 3] * alpha)
  }
}
