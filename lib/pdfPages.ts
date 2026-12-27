import { toPdfPoint } from "./pdfEdit.ts"

type Bytes = Uint8Array<ArrayBuffer>

const load = async (source: ArrayBuffer) => {
  const lib = await import("pdf-lib")
  return { lib, pdf: await lib.PDFDocument.load(source) }
}

/** pages null ise tüm sayfalar döndürülür */
export async function rotatePages(source: ArrayBuffer, pages: number[] | null, turn: number): Promise<Bytes> {
  const { lib, pdf } = await load(source)
  pdf.getPages().forEach((page, i) => {
    if (!pages || pages.includes(i)) page.setRotation(lib.degrees((page.getRotation().angle + turn) % 360))
  })
  return new Uint8Array(await pdf.save())
}

/** Kalan sayfalar yeni belgeye kopyalanır: silinen içerik dosyada kalmaz */
export async function deletePages(source: ArrayBuffer, pages: number[]): Promise<Bytes> {
  const { lib, pdf } = await load(source)
  const output = await lib.PDFDocument.create()
  const keep = pdf.getPageIndices().filter((i) => !pages.includes(i))
  for (const page of await output.copyPages(pdf, keep)) output.addPage(page)
  return new Uint8Array(await output.save())
}

/** Görünen (döndürülmüş) sayfanın boyutu ve açısı */
function view(page: import("pdf-lib").PDFPage) {
  const box = page.getCropBox()
  const rotation = ((page.getRotation().angle % 360) + 360) % 360
  const side = rotation % 180 !== 0
  return { box, rotation, width: side ? box.height : box.width, height: side ? box.width : box.height }
}

export async function addPageNumbers(source: ArrayBuffer, position: "center" | "right"): Promise<Bytes> {
  const { lib, pdf } = await load(source)
  const font = await pdf.embedFont(lib.StandardFonts.Helvetica)
  const total = pdf.getPageCount()
  pdf.getPages().forEach((page, i) => {
    const { box, rotation, width, height } = view(page)
    const label = `${i + 1} / ${total}`
    const textWidth = font.widthOfTextAtSize(label, 10)
    const x = position === "center" ? (width - textWidth) / 2 : width - textWidth - 32
    page.drawText(label, { ...toPdfPoint(box, rotation, x, height - 24), size: 10, font, rotate: lib.degrees(rotation) })
  })
  return new Uint8Array(await pdf.save())
}

// Yazı görsele çevrilir: standart PDF yazı tipleri ş, ğ, ı ve Latin dışı harfleri yazamaz
async function textImage(text: string) {
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")!
  const font = "bold 96px sans-serif"
  context.font = font
  canvas.width = Math.ceil(context.measureText(text).width) + 16
  canvas.height = 128
  context.font = font
  context.fillStyle = "#808080"
  context.textBaseline = "middle"
  context.fillText(text, 8, 64)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("canvas")
  return blob.arrayBuffer()
}

/** Her sayfanın ortasına çapraz filigran */
export async function addWatermark(source: ArrayBuffer, text: string, opacity: number): Promise<Bytes> {
  const { lib, pdf } = await load(source)
  const image = await pdf.embedPng(await textImage(text))
  for (const page of pdf.getPages()) {
    const { box, rotation, width: w, height: h } = view(page)
    const scale = (Math.hypot(w, h) * 0.6) / image.width
    const [width, height] = [image.width * scale, image.height * scale]
    const angle = ((rotation + 45) * Math.PI) / 180
    const center = toPdfPoint(box, rotation, w / 2, h / 2)
    page.drawImage(image, {
      x: center.x - (Math.cos(angle) * width) / 2 + (Math.sin(angle) * height) / 2,
      y: center.y - (Math.sin(angle) * width) / 2 - (Math.cos(angle) * height) / 2,
      width,
      height,
      opacity,
      rotate: lib.degrees(rotation + 45),
    })
  }
  return new Uint8Array(await pdf.save())
}
