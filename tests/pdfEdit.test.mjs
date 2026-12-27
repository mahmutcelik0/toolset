import { test } from "node:test"
import assert from "node:assert/strict"
import { toPdfPoint, removeBackground } from "../lib/pdfEdit.ts"

test("görünen koordinat PDF koordinatına döner", () => {
  const box = { x: 10, y: 20, width: 600, height: 800 }
  // Görünen sol üst köşe her dönüşte sayfanın farklı köşesidir
  assert.deepEqual(toPdfPoint(box, 0, 0, 0), { x: 10, y: 820 })
  assert.deepEqual(toPdfPoint(box, 90, 0, 0), { x: 10, y: 20 })
  assert.deepEqual(toPdfPoint(box, 180, 0, 0), { x: 610, y: 20 })
  assert.deepEqual(toPdfPoint(box, 270, 0, 0), { x: 610, y: 820 })
  assert.deepEqual(toPdfPoint(box, 90, 5, 7), { x: 17, y: 25 })
})

test("imza görselinde kâğıt zemini saydam olur, mürekkep kalır", () => {
  const paper = [190, 188, 180, 255]
  const data = new Uint8ClampedArray([...paper, ...paper, ...paper, 20, 30, 90, 255, 0, 0, 0, 0])
  removeBackground(data)
  assert.deepEqual([data[3], data[7], data[11], data[15], data[19]], [0, 0, 0, 255, 0])
})
