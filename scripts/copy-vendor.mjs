// Tarayıcıda çalışan motorların dosyaları kendi sitemizden sunulur (üçüncü taraf sunucuya istek gitmez)
import { cpSync, mkdirSync, readdirSync, rmSync } from "node:fs"

const copy = (from, to) => cpSync(`node_modules/${from}`, `public/vendor/${to}`)

rmSync("public/vendor", { recursive: true, force: true })
mkdirSync("public/vendor/tesseract", { recursive: true })
copy("@neslinesli93/qpdf-wasm/dist/qpdf.wasm", "qpdf.wasm")
copy("tesseract.js/dist/worker.min.js", "tesseract/worker.min.js")
for (const file of readdirSync("node_modules/tesseract.js-core")) {
  if (file.endsWith("lstm.wasm.js")) copy(`tesseract.js-core/${file}`, `tesseract/${file}`)
}
// OCR dilleri: yeni dil eklemek için paketi kurup buraya yazın
for (const lang of ["eng", "tur"]) copy(`@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`, `tessdata/${lang}.traineddata.gz`)
