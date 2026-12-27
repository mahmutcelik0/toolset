export const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }

export async function renderImage(file: Blob, type: string, quality: number, size?: { width: number; height: number }) {
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  canvas.width = size?.width ?? bitmap.width
  canvas.height = size?.height ?? bitmap.height
  const context = canvas.getContext("2d")!
  // JPEG saydamlık tutmaz; siyah yerine beyaz zemin
  if (type === "image/jpeg") {
    context.fillStyle = "#fff"
    context.fillRect(0, 0, canvas.width, canvas.height)
  }
  context.imageSmoothingQuality = "high"
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  // Desteklenmeyen biçimde tarayıcı sessizce PNG döndürür
  return blob?.type === type ? { blob, width: canvas.width, height: canvas.height } : null
}
