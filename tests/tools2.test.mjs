import test from "node:test"
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { basicAuth, chmod, convertColor, decrypt, encrypt, fromBinary, numberBases, parseUrl, roman, slugify, toBinary, totp } from "../lib/transforms.ts"
import { ulid, mac, port } from "../lib/generate.ts"
import { unzip, zip } from "../lib/zip.ts"
import { fitToSize } from "../lib/fit.ts"
import { ico } from "../lib/ico.ts"
import { convertUnit, tidy } from "../lib/units.ts"

test("metin dönüşümleri", async () => {
  assert.equal(slugify("Çılgın Işık: Ölçü & Şans!\nSecond Line"), "cilgin-isik-olcu-sans\nsecond-line")
  assert.equal(fromBinary(toBinary("ağ 👍")), "ağ 👍")
  assert.throws(() => fromBinary("0101"))
  assert.equal(roman("2026"), "MMXXVI")
  assert.equal(roman("mcmxcix"), "1999")
  assert.throws(() => roman("IIII"))
  assert.match(numberBases("0xff"), /DEC: 255[\s\S]*BIN: 0b11111111/)
  assert.match(numberBases("123456789012345678901234567890"), /DEC: 123456789012345678901234567890/)
  assert.match(convertColor("#3b82f6"), /rgb\(59, 130, 246\)[\s\S]*hsl\(217, 91%, 60%\)/)
  assert.match(convertColor("hsl(0, 100%, 50%)"), /#ff0000/)
  assert.throws(() => convertColor("red"))
  assert.match(parseUrl("https://a.com/x?q=1&q=2"), /q = 1\n {2}q = 2/)
  assert.match(chmod("755"), /^rwxr-xr-x/)
  assert.match(chmod("rw-r--r--"), /^644/)
  assert.equal(basicAuth("admin:secret"), "Authorization: Basic YWRtaW46c2VjcmV0")
  const secret = await encrypt("gizli ş", "parola")
  assert.equal(await decrypt(secret, "parola"), "gizli ş")
  await assert.rejects(decrypt(secret, "yanlış"))
  // RFC 6238 test vektörü
  assert.equal(await totp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 59_000), "287082")
})

test("üreteçler", () => {
  assert.match(ulid(0), /^0{10}[0-9A-HJKMNP-TV-Z]{16}$/)
  assert.ok(ulid(1000) < ulid(2000))
  assert.match(mac(), /^[0-9a-f][26ae](:[0-9a-f]{2}){5}$/)
  assert.ok(port() >= 1024 && port() <= 65535)
})

test("sistemin zip komutuyla sıkıştırılmış arşiv açılır", async () => {
  const dir = mkdtempSync(join(tmpdir(), "unzip-"))
  writeFileSync(join(dir, "a.txt"), "tekrar ".repeat(500))
  execFileSync("zip", ["-q", "t.zip", "a.txt"], { cwd: dir })
  const [entry] = unzip(new Uint8Array(readFileSync(join(dir, "t.zip"))))
  assert.equal(entry.name, "a.txt")
  assert.equal(new TextDecoder().decode(await entry.read()), "tekrar ".repeat(500))
  const [own] = unzip(zip([{ name: "b", data: new Uint8Array([1, 2]) }]))
  assert.deepEqual([...(await own.read())], [1, 2])
  assert.throws(() => unzip(new Uint8Array(40)))
})

test("hedef boyuta sığdırır ya da null döner", async () => {
  const encode = async (scale, quality) => ({ size: Math.round(1000 * scale * scale * quality) })
  assert.ok((await fitToSize(encode, 600)).size <= 600)
  assert.ok((await fitToSize(encode, 600)).size > 550)
  assert.ok((await fitToSize(encode, 100)).size <= 100)
  assert.equal(await fitToSize(encode, 0), null)
})

test("ico başlığı görsel sayısını ve konumları taşır", () => {
  const file = ico([{ size: 16, data: new Uint8Array(3) }, { size: 32, data: new Uint8Array(5) }])
  const view = new DataView(file.buffer)
  assert.equal(view.getUint16(4, true), 2)
  assert.equal(view.getUint32(6 + 16 + 12, true), 6 + 32 + 3)
  assert.equal(file.length, 6 + 32 + 8)
})

test("birim çevirme", () => {
  assert.equal(tidy(convertUnit("length", 1, "km", "m")), "1000")
  assert.equal(tidy(convertUnit("temperature", 100, "°C", "°F")), "212")
  assert.equal(tidy(convertUnit("temperature", 0, "K", "°C")), "-273.15")
  assert.equal(tidy(convertUnit("data", 1, "MiB", "KiB")), "1024")
  assert.equal(tidy(convertUnit("length", 0.3, "m", "m")), "0.3")
})
