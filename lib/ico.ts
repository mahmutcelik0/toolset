/** PNG görsellerinden tek bir .ico dosyası oluşturur */
export function ico(images: { size: number; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const header = 6 + images.length * 16
  const output = new Uint8Array(header + images.reduce((sum, i) => sum + i.data.length, 0))
  const view = new DataView(output.buffer)
  view.setUint16(2, 1, true)
  view.setUint16(4, images.length, true)
  let offset = header
  images.forEach(({ size, data }, i) => {
    const at = 6 + i * 16
    output[at] = output[at + 1] = size >= 256 ? 0 : size
    view.setUint16(at + 4, 1, true)
    view.setUint16(at + 6, 32, true)
    view.setUint32(at + 8, data.length, true)
    view.setUint32(at + 12, offset, true)
    output.set(data, offset)
    offset += data.length
  })
  return output
}
