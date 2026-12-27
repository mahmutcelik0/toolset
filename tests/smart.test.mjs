import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { toolsForFiles, toolsForText } from "../lib/detect.ts"
import { crc32, uniqueNames, zip } from "../lib/zip.ts"
import { placeImage } from "../lib/imagePage.ts"

test("dosyaya göre araç önerir", () => {
  const pdf = { name: "a.pdf", type: "application/pdf" }
  const png = { name: "a.png", type: "image/png" }
  assert.equal(toolsForFiles([pdf])[0], "pdf-editor")
  assert.deepEqual(toolsForFiles([pdf, pdf]), ["pdf-merger", "compare-pdf"])
  assert.deepEqual(toolsForFiles([{ name: "a.HEIC", type: "image/heic" }]), ["heic-to-jpg"])
  assert.equal(toolsForFiles([png, png])[0], "image-to-pdf")
  assert.deepEqual(toolsForFiles([pdf, png]), ["zip-creator", "file-hash-checker"])
})

test("metnin türünü tanır", () => {
  const first = (text) => toolsForText(text)[0]
  assert.equal(first('{"a":1}'), "json-formatter")
  assert.equal(first("eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ.abc"), "jwt-decoder")
  assert.equal(first("https://example.com"), "qr-generator")
  assert.equal(first("1700000000"), "unix-timestamp-converter")
  assert.equal(first("a,b\n1,2"), "csv-to-json")
  assert.equal(first("select * from users"), "sql-formatter")
  assert.equal(first("<note><to>x</to></note>"), "xml-to-json")
  assert.equal(first("SGVsbG8gV29ybGQgMTIz"), "base64")
  assert.equal(first("merhaba dünya"), "word-counter")
  assert.equal(first("internationalism"), "word-counter")
  assert.deepEqual(toolsForText("  "), [])
})

test("ZIP açılabilir ve adlar çakışmaz", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926)
  assert.deepEqual(uniqueNames(["a.jpg", "A.jpg", "a.jpg"]), ["a.jpg", "A-2.jpg", "a-3.jpg"])
  const path = join(mkdtempSync(join(tmpdir(), "zip-")), "t.zip")
  writeFileSync(path, zip([{ name: "ş.txt", data: new TextEncoder().encode("bir") }, { name: "b.txt", data: new TextEncoder().encode("iki") }]))
  assert.match(execFileSync("unzip", ["-t", path]).toString(), /No errors/)
  assert.equal(execFileSync("unzip", ["-p", path, "b.txt"]).toString(), "iki")
})

test("görsel sayfaya sığar ve ortalanır", () => {
  const { page, box } = placeImage(2000, 1000, "a4")
  assert.ok(page[0] > page[1])
  assert.ok(box.width <= page[0] && box.height <= page[1])
  assert.ok(Math.abs(box.x * 2 + box.width - page[0]) < 0.01)
  assert.deepEqual(placeImage(100, 200, "fit").page, [75, 150])
})
