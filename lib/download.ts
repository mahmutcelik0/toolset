export function downloadText(content: string, filename: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** Sonraki adım önerisi bu olayı dinler (components/NextStep.tsx) */
export const DOWNLOAD_EVENT = "toolset:download"

export function downloadBlob(blob: Blob, filename: string) {
  window.dispatchEvent(new CustomEvent(DOWNLOAD_EVENT, { detail: { blob, name: filename } }))
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  // Bazı tarayıcılar indirmeyi tıklamadan hemen sonra başlatmaz
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
