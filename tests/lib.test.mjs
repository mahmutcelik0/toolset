import { test } from "node:test"
import assert from "node:assert/strict"
import { createHmac } from "node:crypto"
import { signHmacJwt } from "../lib/jwt.ts"
import { escapeJsonString, unescapeJsonString } from "../lib/escape.ts"
import { calendarDiff, zonedTimeToDate, offsetMinutes } from "../lib/date.ts"
import { parseCronValues, cronDayMatches } from "../lib/cron.ts"
import { netmaskFromCidr, isContiguousMask, hostRange } from "../lib/ip.ts"
import { diffSequence } from "../lib/diff.ts"
import * as text from "../lib/text.ts"
import { minifyCSS, beautifyCSS } from "../lib/css.ts"

test("JWT imzası Node crypto ile aynı", async () => {
  for (const bits of [256, 384, 512]) {
    const expected = createHmac(`sha${bits}`, "gizli-ş").update("a.b").digest("base64url")
    assert.equal(await signHmacJwt("a.b", "gizli-ş", `HS${bits}`), expected)
  }
})

test("JSON escape / unescape", () => {
  const raw = 'satır 1\n"tırnak" \\ yol'
  assert.equal(escapeJsonString(raw), 'satır 1\\n\\"tırnak\\" \\\\ yol')
  assert.equal(unescapeJsonString(escapeJsonString(raw)), raw)
  assert.equal(unescapeJsonString('"{\\"a\\":1}"'), '{\n  "a": 1\n}')
})

test("takvim farkı her iki sırada aynı", () => {
  const a = new Date(2026, 2, 15), b = new Date(2026, 2, 10)
  assert.deepEqual(calendarDiff(a, b), { years: 0, months: 0, days: 5, hours: 0, minutes: 0, seconds: 0 })
  assert.deepEqual(calendarDiff(a, b), calendarDiff(b, a))
  assert.deepEqual(calendarDiff(new Date(2026, 0, 31), new Date(2026, 2, 1)), { years: 0, months: 1, days: 1, hours: 0, minutes: 0, seconds: 0 })
})

test("saat dilimi: girilen saat kaynak dilime ait", () => {
  assert.equal(zonedTimeToDate("2026-01-15T12:00", "America/New_York").toISOString(), "2026-01-15T17:00:00.000Z")
  assert.equal(zonedTimeToDate("2026-07-15T12:00", "America/New_York").toISOString(), "2026-07-15T16:00:00.000Z")
  assert.equal(offsetMinutes("Asia/Kolkata", new Date("2026-01-01T00:00:00Z")), 330)
})

test("cron alanları", () => {
  assert.deepEqual(parseCronValues("1-5,10", 0, 59), [1, 2, 3, 4, 5, 10])
  assert.deepEqual(parseCronValues("0-30/10", 0, 59), [0, 10, 20, 30])
  assert.deepEqual(parseCronValues("*/15", 0, 59), [0, 15, 30, 45])
  for (const bad of ["*/0", "5-1", "60", "a", "", "1,", "1-"]) assert.equal(parseCronValues(bad, 0, 59), null, bad)
  const all = (min, max) => parseCronValues("*", min, max)
  assert.ok(cronDayMatches(new Date(2026, 0, 1), [1], [1])) // ayın 1'i VEYA pazartesi
  assert.ok(cronDayMatches(new Date(2026, 0, 5), [1], [1]))
  assert.ok(!cronDayMatches(new Date(2026, 0, 6), all(1, 31), [1]))
})

test("IP hesapları", () => {
  assert.equal(netmaskFromCidr(0), 0)
  assert.equal(netmaskFromCidr(24), 0xffffff00)
  assert.equal(hostRange(0, 32).usable, 1)
  assert.equal(hostRange(0, 31).usable, 2)
  assert.equal(hostRange(0, 24).usable, 254)
  assert.ok(isContiguousMask(0xffffff00) && isContiguousMask(0) && !isContiguousMask(0xff00ff00))
})

test("metin farkı: araya satır eklenince sonrası değişmiş sayılmaz", () => {
  const result = diffSequence(["a", "b", "c"], ["a", "x", "b", "c"])
  assert.deepEqual(result.map((r) => r.type), ["unchanged", "added", "unchanged", "unchanged"])
})

test("metin yardımcıları tüm alfabelerde", () => {
  assert.equal(text.camelCase("merhaba dünya"), "merhabaDünya")
  assert.equal(text.capitalizeWords("café dünya"), "Café Dünya")
  assert.equal(text.snakeCase("Привет Мир"), "привет_мир")
  assert.equal(text.splitWords("привет мир").length, 2)
  assert.equal(text.reverseGraphemes("ab👨‍👩‍👧"), "👨‍👩‍👧ba")
})

test("CSS küçültme anlamı bozmaz", () => {
  const out = minifyCSS('a :hover { width : calc(100% - 10px + 2px); content: " ; } " }\n.a > .b ~ .c { color : red; }').output
  assert.equal(out, 'a :hover{width:calc(100% - 10px + 2px);content:" ; } "}.a>.b~.c{color:red}')
  assert.match(beautifyCSS(out).output, /content:" ; } "/)
})
