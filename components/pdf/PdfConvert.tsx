"use client"

import { useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

const QUALITY = { high: 0.8, medium: 0.6, low: 0.4 }

export default function PdfConvert({ mode, t }: { mode: "compress" | "word"; t: Dictionary["components"]["pdf"] }) {
  const compressing = mode === "compress"
  const hint = compressing ? t.compressHint : t.wordHint
  const [file, setFile] = useState<File | null>(null)
  const [method, setMethod] = useState<"keepText" | "asImages">("keepText")
  const [level, setLevel] = useState<keyof typeof QUALITY>("medium")
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "warn" | "error"; msg: string }>({ type: "idle", msg: hint })

  const reset = (next: File | null = file) => {
    setFile(next)
    setResult(null)
    setStatus({ type: "idle", msg: hint })
  }

  const run = async () => {
    if (!file) return
    setBusy(true)
    setResult(null)
    setStatus({ type: "idle", msg: t.working })
    const base = file.name.replace(/\.pdf$/i, "")
    // Dosya açıldıktan sonraki hatalar "okunamadı" diye gösterilmez
    let opened = false
    try {
      const bytes = await file.arrayBuffer()
      // Parolalı dosyalar burada elenir
      const { PDFDocument } = await import("pdf-lib")
      await PDFDocument.load(bytes)
      opened = true
      if (compressing) {
        const { recompressImages, rasterize } = await import("@/lib/pdfCompress")
        const output = await (method === "keepText" ? recompressImages : rasterize)(bytes, QUALITY[level])
        const percent = Math.round((1 - output.length / file.size) * 100)
        // Büyüyen veya değişmeyen dosya "sıkıştırılmış" diye sunulmaz
        if (percent < 1) setStatus({ type: "warn", msg: method === "keepText" ? t.noGainKeepText : t.noGain })
        else {
          setResult({ blob: new Blob([new Uint8Array(output)], { type: "application/pdf" }), name: `${base}-min.pdf` })
          setStatus({ type: "ok", msg: format(t.compressed, { before: formatBytes(file.size), after: formatBytes(output.length), percent }) })
        }
      } else {
        const { pdfToDocx } = await import("@/lib/pdfToWord")
        const { blob, pages } = await pdfToDocx(bytes)
        setResult({ blob, name: `${base}.docx` })
        setStatus({ type: "ok", msg: format(t.wordReady, { pages }) })
      }
    } catch (error) {
      const message = (error as Error).message
      const msg = message === "no-text" ? t.noText : /encrypt|password/i.test(message) ? format(t.encrypted, { name: file.name }) : opened ? t.processFailed : format(t.invalidFile, { name: file.name })
      setStatus({ type: "error", msg })
    } finally {
      setBusy(false)
    }
  }

  const color = { idle: "text-muted-foreground", ok: "text-success", warn: "text-warning", error: "text-destructive" }[status.type]

  return (
    <>
      <FileDrop label={t.dropOne} accept="application/pdf,.pdf" onFiles={([next]) => next && !busy && reset(next)} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        {compressing && (
          <>
            <NativeSelect aria-label={t.method} value={method} disabled={busy} onChange={(e) => { setMethod(e.target.value as "keepText" | "asImages"); reset() }}>
              <NativeSelectOption value="keepText">{t.keepText}</NativeSelectOption>
              <NativeSelectOption value="asImages">{t.asImages}</NativeSelectOption>
            </NativeSelect>
            <NativeSelect aria-label={t.level} value={level} disabled={busy} onChange={(e) => { setLevel(e.target.value as keyof typeof QUALITY); reset() }}>
              <NativeSelectOption value="high">{t.levelHigh}</NativeSelectOption>
              <NativeSelectOption value="medium">{t.levelMedium}</NativeSelectOption>
              <NativeSelectOption value="low">{t.levelLow}</NativeSelectOption>
            </NativeSelect>
          </>
        )}
        <Button disabled={!file || busy} onClick={run}>{compressing ? t.compress : t.toWord}</Button>
        {result && <Button variant="outline" onClick={() => downloadBlob(result.blob, result.name)}>{t.download}</Button>}
      </div>
      <p role="status" className={`text-xs ${color}`}>{status.msg}</p>
    </>
  )
}
