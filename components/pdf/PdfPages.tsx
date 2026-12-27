"use client"

import { useState } from "react"
import { FileDrop, formatBytes, inputClass, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { downloadBlob, downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { addPageNumbers, addWatermark, deletePages, rotatePages } from "@/lib/pdfPages"
import { parsePageRange } from "@/lib/range"

export type PdfPageMode = "rotate" | "delete" | "numbers" | "watermark" | "text"

export default function PdfPages({ mode, t }: { mode: PdfPageMode; t: Dictionary["components"]["extra"] }) {
  const [file, setFile] = useState<File | null>(null)
  const [range, setRange] = useState("")
  const [turn, setTurn] = useState(90)
  const [position, setPosition] = useState<"center" | "right">("center")
  const [text, setText] = useState("CONFIDENTIAL")
  const [opacity, setOpacity] = useState(25)
  const [output, setOutput] = useState("")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)

  const reset = () => { setStatus(null); setOutput("") }
  const fail = (msg: string) => setStatus({ ok: false, msg })

  const run = async () => {
    if (!file) return
    setBusy(true)
    reset()
    try {
      const bytes = await file.arrayBuffer()
      const base = file.name.replace(/\.pdf$/i, "")
      if (mode === "text") {
        const { pdfPageTexts } = await import("@/lib/pdfExtract")
        const pages = await pdfPageTexts(bytes)
        const result = pages.join("\n\n").trim()
        if (!result) return fail(t.noText)
        setOutput(result)
        setStatus({ ok: true, msg: format(t.pagesDone, { pages: pages.length }) })
        return
      }
      const { PDFDocument } = await import("pdf-lib")
      const count = (await PDFDocument.load(bytes)).getPageCount()
      const selected = range.trim() ? parsePageRange(range, count) : null
      if (range.trim() && !selected) return fail(format(t.badRange, { pages: count }))
      if (mode === "delete" && (!selected || new Set(selected).size === count)) return fail(format(t.badDelete, { pages: count }))

      const result =
        mode === "rotate" ? await rotatePages(bytes, selected, turn)
        : mode === "delete" ? await deletePages(bytes, selected!)
        : mode === "numbers" ? await addPageNumbers(bytes, position)
        : await addWatermark(bytes, text, opacity / 100)
      downloadBlob(new Blob([result], { type: "application/pdf" }), `${base}-${mode}.pdf`)
      setStatus({ ok: true, msg: t.downloaded })
    } catch (error) {
      const { name, message } = error as Error
      fail(format(/encrypt|password/i.test(name + message) ? t.encryptedPdf : t.badPdf, { name: file.name }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropPdf} accept="application/pdf,.pdf" onFiles={([next]) => { if (next && !busy) { setFile(next); reset() } }} />
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        {(mode === "rotate" || mode === "delete") && (
          <input aria-label={t.pageRange} placeholder={mode === "rotate" ? t.allPages : t.pageRange} value={range} onChange={(e) => { setRange(e.target.value); reset() }} className={`${inputClass} max-w-56`} />
        )}
        {mode === "rotate" && (
          <NativeSelect aria-label={t.angle} value={turn} onChange={(e) => { setTurn(Number(e.target.value)); reset() }}>
            <NativeSelectOption value={90}>90°</NativeSelectOption>
            <NativeSelectOption value={180}>180°</NativeSelectOption>
            <NativeSelectOption value={270}>270°</NativeSelectOption>
          </NativeSelect>
        )}
        {mode === "numbers" && (
          <NativeSelect aria-label={t.position} value={position} onChange={(e) => { setPosition(e.target.value as "center" | "right"); reset() }}>
            <NativeSelectOption value="center">{t.bottomCenter}</NativeSelectOption>
            <NativeSelectOption value="right">{t.bottomRight}</NativeSelectOption>
          </NativeSelect>
        )}
        {mode === "watermark" && (
          <>
            <input aria-label={t.watermarkText} value={text} onChange={(e) => { setText(e.target.value); reset() }} className={`${inputClass} max-w-64`} />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">{t.opacity}<input type="range" min={5} max={100} value={opacity} onChange={(e) => { setOpacity(Number(e.target.value)); reset() }} className="accent-primary" /></label>
          </>
        )}
        <Button disabled={!file || busy || (mode === "watermark" && !text.trim())} onClick={run}>{mode === "text" ? t.extractText : t.apply}</Button>
        {output && <Button variant="outline" onClick={() => downloadText(output, `${file!.name.replace(/\.pdf$/i, "")}.txt`)}>{t.download}</Button>}
      </div>
      {status && <p role="status" className={`text-xs ${status.ok ? "text-success" : "text-destructive"}`}>{status.msg}</p>}
      {output && <textarea readOnly aria-label={t.output} value={output} className="min-h-72 rounded-xl border bg-card p-4 font-mono text-sm" />}
    </>
  )
}
