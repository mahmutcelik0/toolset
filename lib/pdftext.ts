// PDF metin parçalarını paragraflara toplar ve JPEG üstverisini temizler

export interface TextPiece {
  str: string
  x: number
  y: number
  width: number
  height: number
}

export interface Paragraph {
  text: string
  size: number
}

export function toParagraphs(pieces: TextPiece[]): Paragraph[] {
  const lines: { text: string; y: number; size: number; end: number }[] = []
  for (const piece of pieces) {
    if (!piece.str.trim()) continue
    // XML'in kabul etmediği denetim karakterleri Word dosyasını bozar
    const str = piece.str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    const size = piece.height || 10
    const line = lines.at(-1)
    if (line && Math.abs(line.y - piece.y) < Math.max(line.size, size) * 0.5) {
      const gap = piece.x - line.end > size * 0.2 && !/\s$/.test(line.text) && !/^\s/.test(str)
      line.text += (gap ? " " : "") + str
      line.size = Math.max(line.size, size)
      line.end = piece.x + piece.width
    } else lines.push({ text: str, y: piece.y, size, end: piece.x + piece.width })
  }

  const paragraphs: Paragraph[] = []
  lines.forEach((line, i) => {
    const previous = lines[i - 1]
    const current = paragraphs.at(-1)
    // PDF'de y aşağı indikçe azalır; yukarı sıçrama yeni sütun demektir
    const drop = previous ? previous.y - line.y : 0
    const sameBlock = current && drop > 0 && drop < line.size * 1.7 && Math.abs(line.size - current.size) < 1
    if (sameBlock) current.text += " " + line.text.trim()
    else paragraphs.push({ text: line.text.trim(), size: line.size })
  })
  return paragraphs
}

/** APP1 (EXIF) bölümünü atar: PDF görüntüleyicileri yönü yok sayar, tarayıcı ise uygular */
export function stripExif(jpeg: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [jpeg.subarray(0, 2)]
  let i = 2
  while (i + 4 <= jpeg.length && jpeg[i] === 0xff && jpeg[i + 1] !== 0xda) {
    const end = i + 2 + (jpeg[i + 2] << 8) + jpeg[i + 3]
    if (jpeg[i + 1] !== 0xe1) parts.push(jpeg.subarray(i, end))
    i = end
  }
  parts.push(jpeg.subarray(i))
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  parts.reduce((offset, p) => (out.set(p, offset), offset + p.length), 0)
  return out
}
