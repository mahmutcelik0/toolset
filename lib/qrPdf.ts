/** A4 sayfanın ortasına 10 cm'lik vektörel QR kod çizer (baskıda bulanmaz) */
export async function qrPdf(text: string, level: "L" | "M" | "Q" | "H"): Promise<Blob> {
  const QRCode = (await import("qrcode")).default
  const { PDFDocument, rgb } = await import("pdf-lib")
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: level }).modules

  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595.28, 841.89])
  const side = 283.46
  const cell = side / size
  const left = (page.getWidth() - side) / 2
  const top = (page.getHeight() + side) / 2
  for (let row = 0; row < size; row++) {
    // Yan yana kareler tek parça çizilir; aralarında ince çizgi kalmaz
    for (let col = 0; col < size; col++) {
      if (!data[row * size + col]) continue
      const start = col
      while (col + 1 < size && data[row * size + col + 1]) col++
      page.drawRectangle({ x: left + start * cell, y: top - (row + 1) * cell, width: (col - start + 1) * cell, height: cell, color: rgb(0, 0, 0) })
    }
  }
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" })
}
