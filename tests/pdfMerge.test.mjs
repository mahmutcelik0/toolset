import { test } from "node:test"
import assert from "node:assert/strict"
import { PDFDocument } from "pdf-lib"
import { mergePages, moveItem } from "../lib/pdfMerge.ts"

const make = async (...widths) => {
  const pdf = await PDFDocument.create()
  widths.forEach((w) => pdf.addPage([w, 300]))
  return (await pdf.save()).buffer
}

test("sayfalar verilen sırayla birleşir", async () => {
  const files = new Map([[1, await make(100, 110)], [2, await make(200, 210)]])
  const out = await PDFDocument.load(await mergePages(files, [{ file: 2, page: 1 }, { file: 1, page: 0 }, { file: 2, page: 0 }]))
  assert.deepEqual(out.getPages().map((p) => p.getWidth()), [210, 100, 200])
})

test("öğe taşıma", () => {
  assert.deepEqual(moveItem([1, 2, 3], 0, 2), [2, 3, 1])
  assert.deepEqual(moveItem([1, 2, 3], 2, 0), [3, 1, 2])
  assert.deepEqual(moveItem([1, 2, 3], 0, -1), [1, 2, 3])
})
