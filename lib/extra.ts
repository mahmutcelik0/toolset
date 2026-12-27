import type { TransformKind } from "./transforms.ts"
import type { GeneratorKind } from "./generate.ts"
import type { PdfPageMode } from "@/components/pdf/PdfPages"

// app/[lang]/[tool] rotasından sunulan araçlar: adres -> hangi bileşen, hangi ayarla
export type ExtraTool =
  | { type: "text"; kind: TransformKind }
  | { type: "generator"; kind: GeneratorKind }
  | { type: "pdf"; mode: PdfPageMode }
  | { type: "convert"; to: string }
  | { type: "size"; kb: number }
  | { type: "fileHash" | "zipCreate" | "zipExtract" | "rotateImage" | "cropImage" | "watermarkImage" | "combineImages" | "imageBase64" | "colorPicker" | "favicon" | "signPdf" | "units" | "heic" | "excelToCsv" | "csvToExcel" | "gif" | "pdfImages" | "pdfCompare" | "pdfProtect" | "pdfUnlock" | "ocr" }

export const extraTools = {
  "slugify": { type: "text", kind: "slug" },
  "text-to-binary": { type: "text", kind: "binary" },
  "nato-alphabet": { type: "text", kind: "nato" },
  "roman-numeral-converter": { type: "text", kind: "roman" },
  "number-base-converter": { type: "text", kind: "base" },
  "color-converter": { type: "text", kind: "color" },
  "url-parser": { type: "text", kind: "url" },
  "chmod-calculator": { type: "text", kind: "chmod" },
  "basic-auth-generator": { type: "text", kind: "basicAuth" },
  "text-encryption": { type: "text", kind: "encrypt" },
  "markdown-to-html": { type: "text", kind: "markdown" },
  "otp-generator": { type: "text", kind: "totp" },
  "ulid-generator": { type: "generator", kind: "ulid" },
  "token-generator": { type: "generator", kind: "token" },
  "mac-address-generator": { type: "generator", kind: "mac" },
  "random-port-generator": { type: "generator", kind: "port" },
  "rsa-key-generator": { type: "generator", kind: "rsa" },
  "file-hash-checker": { type: "fileHash" },
  "zip-creator": { type: "zipCreate" },
  "zip-extractor": { type: "zipExtract" },
  "crop-image": { type: "cropImage" },
  "rotate-image": { type: "rotateImage" },
  "watermark-image": { type: "watermarkImage" },
  "combine-images": { type: "combineImages" },
  "image-to-base64": { type: "imageBase64" },
  "image-color-picker": { type: "colorPicker" },
  "favicon-generator": { type: "favicon" },
  "compress-image-to-100kb": { type: "size", kb: 100 },
  "compress-image-to-200kb": { type: "size", kb: 200 },
  "compress-image-to-500kb": { type: "size", kb: 500 },
  "png-to-jpg": { type: "convert", to: "image/jpeg" },
  "jpg-to-png": { type: "convert", to: "image/png" },
  "webp-to-jpg": { type: "convert", to: "image/jpeg" },
  "webp-to-png": { type: "convert", to: "image/png" },
  "rotate-pdf": { type: "pdf", mode: "rotate" },
  "delete-pdf-pages": { type: "pdf", mode: "delete" },
  "pdf-page-numbers": { type: "pdf", mode: "numbers" },
  "watermark-pdf": { type: "pdf", mode: "watermark" },
  "pdf-to-text": { type: "pdf", mode: "text" },
  "sign-pdf": { type: "signPdf" },
  "unit-converter": { type: "units" },
  "heic-to-jpg": { type: "heic" },
  "excel-to-csv": { type: "excelToCsv" },
  "csv-to-excel": { type: "csvToExcel" },
  "gif-maker": { type: "gif" },
  "extract-pdf-images": { type: "pdfImages" },
  "compare-pdf": { type: "pdfCompare" },
  "protect-pdf": { type: "pdfProtect" },
  "unlock-pdf": { type: "pdfUnlock" },
  "image-to-text": { type: "ocr" },
} satisfies Record<string, ExtraTool>

export type ExtraSlug = keyof typeof extraTools
