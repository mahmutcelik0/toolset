// QR koda yazılacak metni türüne göre hazırlar

export const QR_TYPES = ["url", "text", "wifi", "email", "phone", "sms", "vcard"] as const
export type QrType = (typeof QR_TYPES)[number]

export const emptyQrFields = {
  url: "", text: "", ssid: "", password: "", security: "WPA", hidden: "",
  email: "", subject: "", message: "", phone: "", name: "", company: "", website: "",
}
export type QrFields = typeof emptyQrFields

const wifi = (s: string) => s.replace(/([\\;,:"])/g, "\\$1")
const card = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n")

/** Zorunlu alan boşsa "" döner */
export function qrPayload(type: QrType, f: QrFields): string {
  const phone = f.phone.replace(/[^\d+*#]/g, "")
  switch (type) {
    case "text":
      return f.text
    case "url": {
      const url = f.url.trim()
      // "localhost:3000" şema değil, port
      return !url || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url) ? url : `https://${url}`
    }
    case "wifi":
      if (!f.ssid) return ""
      return `WIFI:T:${f.security};S:${wifi(f.ssid)};${f.security === "nopass" ? "" : `P:${wifi(f.password)};`}${f.hidden ? "H:true;" : ""};`
    case "email": {
      if (!f.email.trim()) return ""
      const query = [["subject", f.subject], ["body", f.message]]
        .filter(([, value]) => value)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&")
      return `mailto:${f.email.trim()}${query ? `?${query}` : ""}`
    }
    case "phone":
      return phone && `tel:${phone}`
    case "sms":
      return phone && `SMSTO:${phone}:${f.message}`
    case "vcard": {
      const name = f.name.trim()
      if (!name) return ""
      const space = name.lastIndexOf(" ")
      const [first, last] = space < 0 ? [name, ""] : [name.slice(0, space), name.slice(space + 1)]
      const optional = [["ORG", card(f.company)], ["TEL", phone], ["EMAIL", card(f.email.trim())], ["URL", f.website.trim()]]
      return ["BEGIN:VCARD", "VERSION:3.0", `N:${card(last)};${card(first)};;;`, `FN:${card(name)}`, ...optional.filter(([, v]) => v).map(([k, v]) => `${k}:${v}`), "END:VCARD"].join("\r\n")
    }
  }
}
