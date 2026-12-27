import { test } from "node:test"
import assert from "node:assert/strict"
import { minifySql, minifyHtml } from "../lib/code.ts"
import { randomInt, randomString, generatePassword, CHARSETS } from "../lib/random.ts"
import { loremIpsum } from "../lib/lorem.ts"
import { fakeRecords, toCsv } from "../lib/fake.ts"

test("SQL küçültme metinleri ve ipuçlarını korur", () => {
  assert.equal(minifySql("SELECT  a , b -- not\nFROM t /* x */ WHERE n = 'a  --  b' ;"), "SELECT a,b FROM t WHERE n='a  --  b';")
  assert.equal(minifySql("select /*+ INDEX(t) */ 1 - -1, [my col] from t"), "select /*+ INDEX(t) */ 1 - -1,[my col] from t")
  assert.equal(minifySql(`select "a  b", 'it''s' from x`), `select "a  b",'it''s' from x`)
})

test("HTML küçültme görünümü değiştirmez", () => {
  assert.equal(minifyHtml("<div>\n  <p> <b>a</b>  <i>b</i> </p>\n  <!-- c -->\n</div>"), "<div><p><b>a</b> <i>b</i></p></div>")
  assert.equal(minifyHtml("<pre>  x\n  y </pre>"), "<pre>  x\n  y </pre>")
  assert.equal(minifyHtml('<a   title="a  >  b"  >x</a>'), '<a title="a  >  b">x</a>')
  assert.equal(minifyHtml("<script>\n// a\nlet x = '<!-- y -->'\n</script>"), "<script>\n// a\nlet x = '<!-- y -->'\n</script>")
  assert.equal(minifyHtml("<p>1 < 2</p>"), "<p>1 < 2</p>")
})

test("rastgele üreticiler sınırlar içinde", () => {
  for (let i = 0; i < 200; i++) assert.ok(randomInt(7) < 7)
  assert.match(randomString(32, "ab"), /^[ab]{32}$/)
  assert.equal(randomString(5, ""), "")
  for (let i = 0; i < 50; i++) {
    const { password } = generatePassword(4, ["lower", "upper", "digits", "symbols"])
    assert.equal(password.length, 4)
    for (const set of Object.values(CHARSETS)) assert.ok([...password].some((c) => set.includes(c)), password)
  }
  assert.doesNotMatch(generatePassword(200, ["lower", "upper", "digits"], true).password, /[il1Lo0O]/)
  assert.equal(generatePassword(10, []).password, "")
})

test("lorem ipsum ve sahte veri", () => {
  assert.equal(loremIpsum("words", 12, true).split(" ").length, 12)
  assert.equal(loremIpsum("paragraphs", 3, true).split("\n\n").length, 3)
  assert.ok(loremIpsum("sentences", 2, true).startsWith("Lorem ipsum"))
  const rows = fakeRecords(3, ["id", "email"])
  assert.equal(rows.length, 3)
  assert.match(rows[0].email, /@example\.(com|org|net)$/)
  assert.equal(toCsv([{ id: '1,"a"' }], ["id"]), 'id\n"1,""a"""')
})
