import { test } from "node:test"
import assert from "node:assert/strict"
import { toPdfPoint } from "../lib/pdfEdit.ts"

test("görünen koordinat PDF koordinatına döner", () => {
  const box = { x: 10, y: 20, width: 600, height: 800 }
  // Görünen sol üst köşe her dönüşte sayfanın farklı köşesidir
  assert.deepEqual(toPdfPoint(box, 0, 0, 0), { x: 10, y: 820 })
  assert.deepEqual(toPdfPoint(box, 90, 0, 0), { x: 10, y: 20 })
  assert.deepEqual(toPdfPoint(box, 180, 0, 0), { x: 610, y: 20 })
  assert.deepEqual(toPdfPoint(box, 270, 0, 0), { x: 610, y: 820 })
  assert.deepEqual(toPdfPoint(box, 90, 5, 7), { x: 17, y: 25 })
})
