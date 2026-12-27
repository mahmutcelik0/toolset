import { loadPdfjs, pdfjsOptions } from "./pdfCompress.ts"
import { toParagraphs, type Paragraph, type TextPiece } from "./pdftext.ts"

export async function pdfToDocx(source: ArrayBuffer): Promise<{ blob: Blob; pages: number }> {
  const pdfjs = await loadPdfjs()
  const input = await pdfjs.getDocument(pdfjsOptions(source)).promise
  const pages: Paragraph[][] = []
  try {
    for (let number = 1; number <= input.numPages; number++) {
      const content = await (await input.getPage(number)).getTextContent()
      const pieces: TextPiece[] = content.items.flatMap((item) =>
        "str" in item ? [{ str: item.str, x: item.transform[4], y: item.transform[5], width: item.width, height: item.height }] : []
      )
      pages.push(toParagraphs(pieces))
    }
  } finally {
    await input.loadingTask.destroy()
  }
  if (!pages.some((page) => page.length)) throw new Error("no-text")

  const { Document, Packer, Paragraph, TextRun, PageBreak } = await import("docx")
  const children = pages.flatMap((page, index) => [
    ...(index ? [new Paragraph({ children: [new PageBreak()] })] : []),
    // docx boyutu yarım punto cinsindendir
    ...page.map((p) => new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: p.text, size: Math.round(Math.min(72, Math.max(6, p.size)) * 2) })] })),
  ])
  return { blob: await Packer.toBlob(new Document({ sections: [{ children }] })), pages: pages.length }
}
