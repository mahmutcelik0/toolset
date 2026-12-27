/**
 * Hedef boyutun altındaki en kaliteli sonucu bulur: önce kaliteyi arar,
 * en düşük kalite de sığmazsa görseli küçültür.
 */
export async function fitToSize<T extends { size: number }>(encode: (scale: number, quality: number) => Promise<T>, maxBytes: number): Promise<T | null> {
  for (let scale = 1; scale > 0.05; scale *= 0.8) {
    let low = 0.4
    let high = 0.95
    let best = await encode(scale, low)
    if (best.size > maxBytes) continue
    for (let i = 0; i < 6; i++) {
      const quality = (low + high) / 2
      const next = await encode(scale, quality)
      if (next.size <= maxBytes) { best = next; low = quality }
      else high = quality
    }
    return best
  }
  return null
}
