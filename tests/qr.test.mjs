import { test } from "node:test"
import assert from "node:assert/strict"
import { qrPayload, emptyQrFields } from "../lib/qr.ts"

const make = (type, fields) => qrPayload(type, { ...emptyQrFields, ...fields })

test("QR içerik türleri", () => {
  assert.equal(make("url", { url: " example.com/a " }), "https://example.com/a")
  assert.equal(make("url", { url: "localhost:3000" }), "https://localhost:3000")
  assert.equal(make("url", { url: "mailto:a@b.co" }), "mailto:a@b.co")
  assert.equal(make("wifi", { ssid: "My;Net", password: 'a:b"c\\' }), 'WIFI:T:WPA;S:My\\;Net;P:a\\:b\\"c\\\\;;')
  assert.equal(make("wifi", { ssid: "open", security: "nopass", password: "x", hidden: "1" }), "WIFI:T:nopass;S:open;H:true;;")
  assert.equal(make("email", { email: "a@b.co", subject: "Hi & bye" }), "mailto:a@b.co?subject=Hi%20%26%20bye")
  assert.equal(make("phone", { phone: "+90 (555) 111-22-33" }), "tel:+905551112233")
  assert.equal(make("sms", { phone: "555", message: "hey" }), "SMSTO:555:hey")
  assert.match(make("vcard", { name: "Ada King Lovelace", company: "A, B" }), /N:Lovelace;Ada King;;;\r\nFN:Ada King Lovelace\r\nORG:A\\, B\r\nEND:VCARD$/)
  for (const type of ["url", "text", "wifi", "email", "phone", "sms", "vcard"]) assert.equal(make(type, {}), "", type)
})
