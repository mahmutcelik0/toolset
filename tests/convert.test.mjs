import { test } from "node:test"
import assert from "node:assert/strict"
import { detectDelimiter, parseCsv, csvToJson, jsonToCsv } from "../lib/csv.ts"
import { parsePageRange } from "../lib/range.ts"
import { metaTags, sitemapXml } from "../lib/seo.ts"
import { toParagraphs, stripExif } from "../lib/pdftext.ts"

test("CSV tırnak, satır sonu ve ayraç", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x,y","he said ""hi""\nbye"\n\n', ","), [["a", "b"], ["x,y", 'he said "hi"\nbye']])
  assert.equal(detectDelimiter('"a,b";c;d\n1;2;3'), ";")
  assert.throws(() => parseCsv('a\n"b', ","), /unclosed-quote/)
  assert.deepEqual(csvToJson("\uFEFFid,zip,ok,n,id\n1,007,true,,2", ",", true), [{ id: 1, zip: "007", ok: true, n: null, id_2: 2 }])
  assert.deepEqual(csvToJson("a\n12345678901234567890", ",", true), [{ a: "12345678901234567890" }])
})

test("JSON -> CSV iç içe alanlar ve gidiş dönüş", () => {
  assert.equal(jsonToCsv([{ a: 1, b: { c: "x,y" } }, { d: [1, 2] }], ","), 'a,b.c,d\n1,"x,y",\n,,"[1,2]"')
  const rows = [{ name: 'A "q"', note: "l1\nl2" }]
  assert.deepEqual(csvToJson(jsonToCsv(rows, ";"), ";", false), rows)
  assert.throws(() => jsonToCsv([1, 2], ","), /not-objects/)
})

test("sayfa aralığı", () => {
  assert.deepEqual(parsePageRange("1-3, 5", 6), [0, 1, 2, 4])
  assert.deepEqual(parsePageRange("4-", 5), [3, 4])
  for (const bad of ["0", "7", "3-1", "a", ""]) assert.equal(parsePageRange(bad, 6), null, bad)
})

test("meta etiket ve sitemap kaçışları", () => {
  assert.match(metaTags({ title: 'A "B" <x>', description: "", url: "", image: "", siteName: "", noindex: true }), /<title>A &quot;B&quot; &lt;x&gt;<\/title>\n<meta name="robots"/)
  const { xml, count, invalid } = sitemapXml("https://a.com/?x=1&y=2\nhttps://a.com/?x=1&y=2#h\njavascript:alert(1)\nfoo", "2026-12-27")
  assert.equal(count, 1)
  assert.deepEqual(invalid, ["javascript:alert(1)", "foo"])
  assert.match(xml, /<loc>https:\/\/a\.com\/\?x=1&amp;y=2<\/loc>\n {4}<lastmod>2026-12-27/)
})

test("PDF satırları paragraflara toplanır", () => {
  const piece = (str, x, y, height = 10) => ({ str, x, y, height, width: str.length * 5 })
  assert.deepEqual(
    toParagraphs([piece("Title", 0, 700, 20), piece("Hello", 0, 660), piece("world", 30, 660), piece("next\u0001 line", 0, 648), piece("New", 0, 600)]),
    [{ text: "Title", size: 20 }, { text: "Hello world next line", size: 10 }, { text: "New", size: 10 }]
  )
})

test("JPEG EXIF bölümü atılır", () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 3, 1, 0xff, 0xe1, 0, 4, 2, 2, 0xff, 0xda, 9, 0xff, 0xd9])
  assert.deepEqual([...stripExif(jpeg)], [0xff, 0xd8, 0xff, 0xe0, 0, 3, 1, 0xff, 0xda, 9, 0xff, 0xd9])
})
