// pdfjs'in çalışma anında istediği dosyalar (görsel çözücüler, karakter haritaları, yazı tipleri)
import { cpSync, rmSync } from "node:fs"

rmSync("public/pdfjs", { recursive: true, force: true })
for (const folder of ["wasm", "cmaps", "standard_fonts"]) {
  cpSync(`node_modules/pdfjs-dist/${folder}`, `public/pdfjs/${folder}`, { recursive: true })
}
