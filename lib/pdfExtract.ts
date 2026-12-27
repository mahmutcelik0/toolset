import { loadPdfjs, pdfjsOptions } from "./pdfCompress"

/** Her sayfanın metni */
export async function pdfPageTexts(source: ArrayBuffer): Promise<string[]> {
  const pdfjs = await loadPdfjs()
  const input = await pdfjs.getDocument(pdfjsOptions(source)).promise
  const pages: string[] = []
  try {
    for (let number = 1; number <= input.numPages; number++) {
      const content = await (await input.getPage(number)).getTextContent()
      pages.push(content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : "") : "")).join("").trim())
    }
  } finally {
    await input.loadingTask.destroy()
  }
  return pages
}
