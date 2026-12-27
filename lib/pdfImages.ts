import { loadPdfjs, pdfjsOptions } from "./pdfCompress"

interface Decoded {
  width: number
  height: number
  kind?: number
  data?: Uint8Array | Uint8ClampedArray
  bitmap?: ImageBitmap
}

/** pdfjs'in çözdüğü piksel verisini tuvale çizer. kind: 1 = 1 bit gri, 2 = RGB, 3 = RGBA */
function draw(image: Decoded) {
  const canvas = document.createElement("canvas")
  canvas.width = image.width
  canvas.height = image.height
  const context = canvas.getContext("2d")!
  if (image.bitmap) context.drawImage(image.bitmap, 0, 0)
  else {
    const output = context.createImageData(image.width, image.height)
    const source = image.data!
    const stride = Math.ceil(image.width / 8)
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const i = y * image.width + x
        const at = i * 4
        if (image.kind === 1) {
          const value = source[y * stride + (x >> 3)] & (0x80 >> (x & 7)) ? 255 : 0
          output.data.set([value, value, value, 255], at)
        } else {
          const size = image.kind === 3 ? 4 : 3
          output.data.set([source[i * size], source[i * size + 1], source[i * size + 2], size === 4 ? source[i * size + 3] : 255], at)
        }
      }
    }
    context.putImageData(output, 0, 0)
  }
  return canvas
}

export async function extractImages(source: ArrayBuffer): Promise<{ name: string; blob: Blob }[]> {
  const pdfjs = await loadPdfjs()
  const input = await pdfjs.getDocument(pdfjsOptions(source)).promise
  const seen = new Set<string>()
  const found: { name: string; blob: Blob }[] = []
  try {
    for (let number = 1; number <= input.numPages; number++) {
      const page = await input.getPage(number)
      const { fnArray, argsArray } = await page.getOperatorList()
      for (let i = 0; i < fnArray.length; i++) {
        let image: Decoded | null = null
        if (fnArray[i] === pdfjs.OPS.paintImageXObject) {
          const id = argsArray[i][0] as string
          if (seen.has(id)) continue
          seen.add(id)
          // "g_" ile başlayanlar belge genelinde paylaşılır
          const store = id.startsWith("g_") ? page.commonObjs : page.objs
          image = await new Promise<Decoded>((resolve) => store.get(id, resolve))
        } else if (fnArray[i] === pdfjs.OPS.paintInlineImageXObject) image = argsArray[i][0] as Decoded
        if (!image || !(image.bitmap || image.data)) continue
        const blob = await new Promise<Blob | null>((resolve) => draw(image!).toBlob(resolve, "image/png"))
        if (blob) found.push({ name: `image-${found.length + 1}.png`, blob })
      }
    }
  } finally {
    await input.loadingTask.destroy()
  }
  return found
}
