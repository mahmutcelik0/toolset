import { stripExif } from "./pdftext.ts"

const MAX_SIDE = 2000

async function toJpeg(canvas: HTMLCanvasElement, quality: number) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
  if (!blob) throw new Error("canvas")
  return new Uint8Array(await blob.arrayBuffer())
}

// Dosyalar scripts/copy-pdfjs.mjs ile public/pdfjs altına kopyalanır
export const pdfjsOptions = (source: ArrayBuffer) => ({
  data: source.slice(0),
  wasmUrl: "/pdfjs/wasm/",
  cMapUrl: "/pdfjs/cmaps/",
  cMapPacked: true,
  standardFontDataUrl: "/pdfjs/standard_fonts/",
})

export async function loadPdfjs() {
  // legacy derleme daha eski tarayıcılarda da çalışır
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs")
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString()
  return pdfjs
}

/** Metni koruyarak yalnızca gömülü JPEG görselleri yeniden sıkıştırır */
export async function recompressImages(source: ArrayBuffer, quality: number): Promise<Uint8Array> {
  const { PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFArray } = await import("pdf-lib")
  const pdf = await PDFDocument.load(source)
  const context = pdf.context
  const name = (key: string) => PDFName.of(key)

  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream)) continue
    const dict = object.dict
    if (dict.lookup(name("Subtype")) !== name("Image")) continue
    let filter = dict.lookup(name("Filter"))
    if (filter instanceof PDFArray && filter.size() === 1) filter = filter.lookup(0)
    if (filter !== name("DCTDecode") || dict.has(name("Decode")) || dict.lookup(name("Mask")) instanceof PDFArray) continue
    // CMYK ve özel renk uzayları canvas'ta bozulur
    const space = dict.lookup(name("ColorSpace"))
    const icc = space instanceof PDFArray && space.lookup(0) === name("ICCBased") ? space.lookup(1) : null
    const channels = icc instanceof PDFRawStream ? icc.dict.lookup(name("N")) : null
    const rgbLike = space === name("DeviceRGB") || space === name("DeviceGray") || (channels instanceof PDFNumber && channels.asNumber() !== 4)
    if (!rgbLike) continue

    try {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(stripExif(object.contents))], { type: "image/jpeg" }))
      const masked = dict.has(name("SMask")) || dict.has(name("Mask"))
      const scale = masked ? 1 : Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      const bytes = await toJpeg(canvas, quality)
      if (bytes.length >= object.contents.length) continue
      dict.set(name("Width"), PDFNumber.of(canvas.width))
      dict.set(name("Height"), PDFNumber.of(canvas.height))
      dict.set(name("ColorSpace"), name("DeviceRGB"))
      dict.set(name("BitsPerComponent"), PDFNumber.of(8))
      dict.set(name("Filter"), name("DCTDecode"))
      dict.delete(name("DecodeParms"))
      context.assign(ref, PDFRawStream.of(dict, bytes))
    } catch {
      // Çözülemeyen görsel olduğu gibi kalır
    }
  }
  return pdf.save()
}

/** Her sayfayı görsele çevirir: daha küçük olabilir ama metin seçilemez */
export async function rasterize(source: ArrayBuffer, quality: number): Promise<Uint8Array> {
  const { PDFDocument } = await import("pdf-lib")
  const pdfjs = await loadPdfjs()
  const input = await pdfjs.getDocument({ ...pdfjsOptions(source), stopAtErrors: true }).promise
  const output = await PDFDocument.create()
  try {
    for (let number = 1; number <= input.numPages; number++) {
      const page = await input.getPage(number)
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(1.5, MAX_SIDE / Math.max(size.width, size.height)) })
      const canvas = document.createElement("canvas")
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await page.render({ canvas, viewport, background: "#fff" }).promise
      const image = await output.embedJpg(await toJpeg(canvas, quality))
      output.addPage([size.width, size.height]).drawImage(image, { x: 0, y: 0, width: size.width, height: size.height })
    }
  } finally {
    await input.loadingTask.destroy()
  }
  return output.save()
}
