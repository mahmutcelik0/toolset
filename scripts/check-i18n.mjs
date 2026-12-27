// Her dilde eksik/fazla anahtarları ve uyuşmayan {yer_tutucu}ları listeler: npm run i18n:check
import { readdirSync, readFileSync } from "node:fs"

const root = new URL("../lib/i18n/locales/", import.meta.url)
const flatten = (value, prefix = "") =>
  typeof value === "object"
    ? Object.assign({}, ...Object.entries(value).map(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k)))
    : { [prefix]: value }
const read = (lang, file) => {
  try {
    return flatten(JSON.parse(readFileSync(new URL(`${lang}/${file}`, root))))
  } catch (error) {
    if (error.code === "ENOENT") return {}
    throw new Error(`${lang}/${file}: ${error.message}`)
  }
}
const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join()

let problems = 0
for (const lang of readdirSync(root).filter((l) => l !== "en" && !l.startsWith("."))) {
  for (const file of readdirSync(new URL("en/", root))) {
    const base = read("en", file)
    const other = read(lang, file)
    const report = (label, keys) => {
      if (!keys.length) return
      problems += keys.length
      console.log(`${lang}/${file}: ${label} (${keys.length}): ${keys.slice(0, 5).join(", ")}`)
    }
    report("eksik", Object.keys(base).filter((k) => !(k in other)))
    report("fazla", Object.keys(other).filter((k) => !(k in base)))
    // "press" gibi bazı dillerde boş kalan metinlerde yer tutucu yoktur
    report("yer tutucu farklı", Object.keys(base).filter((k) => k in other && placeholders(base[k]) !== placeholders(other[k])))
  }
}
console.log(problems ? `${problems} sorun` : "Tüm çeviriler tam")
process.exit(problems ? 1 : 0)
