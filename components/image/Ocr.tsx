"use client"

import { useState } from "react"
import { FileDrop, copyText, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { format } from "@/lib/i18n/format"

const MAX_PAGES = 30

/** Görsel ya da taranmış PDF'i OCR'a verilecek görsellere çevirir */
async function pagesOf(file: File): Promise<(Blob | HTMLCanvasElement)[]> {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return [file]
  const { loadPdfjs, pdfjsOptions } = await import("@/lib/pdfCompress")
  const pdfjs = await loadPdfjs()
  const input = await pdfjs.getDocument(pdfjsOptions(await file.arrayBuffer())).promise
  const pages: HTMLCanvasElement[] = []
  try {
    for (let number = 1; number <= Math.min(input.numPages, MAX_PAGES); number++) {
      const page = await input.getPage(number)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = document.createElement("canvas")
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await page.render({ canvas, viewport, background: "#fff" }).promise
      pages.push(canvas)
    }
  } finally {
    await input.loadingTask.destroy()
  }
  return pages
}

export default function Ocr({ t }: { t: Dictionary["components"]["more"] }) {
  const { lang } = useI18n()
  const [file, setFile] = useState<File | null>(null)
  const [language, setLanguage] = useState(lang === "tr" ? "tur" : "eng")
  const [output, setOutput] = useState("")
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (!file) return
    setBusy(true)
    setOutput("")
    setStatus(t.loadingEngine)
    try {
      const { createWorker } = await import("tesseract.js")
      const base = `${location.origin}/vendor`
      const worker = await createWorker(language.split("+"), 1, { workerPath: `${base}/tesseract/worker.min.js`, corePath: `${base}/tesseract`, langPath: `${base}/tessdata` })
      try {
        const pages = await pagesOf(file)
        const texts: string[] = []
        for (const [i, page] of pages.entries()) {
          setStatus(format(t.reading, { page: i + 1, count: pages.length }))
          texts.push((await worker.recognize(page)).data.text.trim())
        }
        const text = texts.join("\n\n").trim()
        setOutput(text)
        setStatus(text ? t.done : t.nothingFound)
      } finally {
        await worker.terminate()
      }
    } catch {
      setStatus(t.ocrFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropScan} accept="image/*,application/pdf,.pdf" onFiles={([next]) => { if (next && !busy) { setFile(next); setOutput(""); setStatus("") } }} />
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name}</p>}
      <div className={toolbar}>
        <NativeSelect aria-label={t.ocrLanguage} value={language} disabled={busy} onChange={(e) => setLanguage(e.target.value)}>
          <NativeSelectOption value="eng">{t.langEnglish}</NativeSelectOption>
          <NativeSelectOption value="tur">{t.langTurkish}</NativeSelectOption>
          <NativeSelectOption value="tur+eng">{t.langTurkish} + {t.langEnglish}</NativeSelectOption>
        </NativeSelect>
        <Button disabled={!file || busy} onClick={run}>{t.extractText}</Button>
        {output && <Button variant="outline" onClick={() => copyText(output, t)}>{t.copy}</Button>}
        {output && <Button variant="outline" onClick={() => downloadText(output, "text.txt")}>{t.download}</Button>}
      </div>
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
      {output && <textarea readOnly aria-label={t.output} value={output} className="min-h-72 rounded-xl border bg-card p-4 font-mono text-sm" />}
    </>
  )
}
