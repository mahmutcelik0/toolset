export type PageSize = "a4" | "letter" | "fit"

const PAPER = { a4: [595.28, 841.89], letter: [612, 792] }
const MARGIN = 24

/** Görselin sayfadaki yeri (punto). Yatay görselde kâğıt da yatay olur. */
export function placeImage(width: number, height: number, size: PageSize) {
  // 96 dpi varsayımı: 1 piksel = 0.75 punto
  if (size === "fit") {
    const page: [number, number] = [width * 0.75, height * 0.75]
    return { page, box: { x: 0, y: 0, width: page[0], height: page[1] } }
  }
  const [short, long] = PAPER[size]
  const page: [number, number] = width > height ? [long, short] : [short, long]
  const scale = Math.min((page[0] - MARGIN * 2) / width, (page[1] - MARGIN * 2) / height)
  const box = { width: width * scale, height: height * scale, x: 0, y: 0 }
  box.x = (page[0] - box.width) / 2
  box.y = (page[1] - box.height) / 2
  return { page, box }
}
