"use client"

import { useEffect, useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { zip } from "@/lib/zip"

const MAX_SIDE = 5000

interface Image {
  name: string
  blob: Blob
  url: string
}

export default function PdfToImages({ t }: { t: Dictionary["components"]["pdf"] }) {
  const [file, setFile] = useState<File | null>(null)
  const [type, setType] = useState("image/jpeg")
  const [scale, setScale] = useState(2)
  const [images, setImages] = useState<Image[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)

  useEffect(() => () => images.forEach((image) => URL.revokeObjectURL(image.url)), [images])

  const reset = () => { setImages([]); setStatus(null) }

  const run = async () => {
    if (!file) return
    setBusy(true)
    reset()
    const done: Image[] = []
    try {
      const { loadPdfjs, pdfjsOptions } = await import("@/lib/pdfCompress")
      const pdfjs = await loadPdfjs()
      const input = await pdfjs.getDocument({ ...pdfjsOptions(await file.arrayBuffer()), stopAtErrors: true }).promise
      try {
        const base = file.name.replace(/\.pdf$/i, "")
        const digits = String(input.numPages).length
        for (let number = 1; number <= input.numPages; number++) {
          setStatus({ ok: true, msg: `${t.working} ${number}/${input.numPages}` })
          const page = await input.getPage(number)
          const size = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: Math.min(scale, MAX_SIDE / Math.max(size.width, size.height)) })
          const canvas = document.createElement("canvas")
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          await page.render({ canvas, viewport, background: "#fff" }).promise
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92))
          if (!blob) throw new Error("canvas")
          done.push({ name: `${base}-${String(number).padStart(digits, "0")}.${type === "image/png" ? "png" : "jpg"}`, blob, url: URL.createObjectURL(blob) })
        }
      } finally {
        await input.loadingTask.destroy()
      }
      setImages(done)
      setStatus({ ok: true, msg: format(t.imagesReady, { count: done.length }) })
    } catch (error) {
      done.forEach((image) => URL.revokeObjectURL(image.url))
      const { message, name } = error as Error
      setStatus({ ok: false, msg: format(/password/i.test(name + message) ? t.encrypted : t.invalidFile, { name: file.name }) })
    } finally {
      setBusy(false)
    }
  }

  const downloadAll = async () => {
    const entries = await Promise.all(images.map(async (image) => ({ name: image.name, data: new Uint8Array(await image.blob.arrayBuffer()) })))
    downloadBlob(new Blob([zip(entries)], { type: "application/zip" }), `${file?.name.replace(/\.pdf$/i, "")}.zip`)
  }

  return (
    <>
      <FileDrop label={t.dropOne} accept="application/pdf,.pdf" onFiles={([next]) => { if (next && !busy) { setFile(next); reset() } }} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        <NativeSelect aria-label={t.imageFormat} value={type} disabled={busy} onChange={(e) => { setType(e.target.value); reset() }}>
          <NativeSelectOption value="image/jpeg">JPG</NativeSelectOption>
          <NativeSelectOption value="image/png">PNG</NativeSelectOption>
        </NativeSelect>
        <NativeSelect aria-label={t.resolution} value={scale} disabled={busy} onChange={(e) => { setScale(Number(e.target.value)); reset() }}>
          <NativeSelectOption value={1}>72 DPI</NativeSelectOption>
          <NativeSelectOption value={2}>144 DPI</NativeSelectOption>
          <NativeSelectOption value={3}>216 DPI</NativeSelectOption>
        </NativeSelect>
        <Button disabled={!file || busy} onClick={run}>{t.toImages}</Button>
        {images.length > 1 && <Button variant="outline" onClick={downloadAll}>{t.downloadZip}</Button>}
      </div>
      {status && <p role="status" className={`text-xs ${status.ok ? "text-muted-foreground" : "text-destructive"}`}>{status.msg}</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="result">
        {images.map((image) => (
          <figure key={image.name} className="flex flex-col gap-2 rounded-xl bg-card p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen görsel */}
            <img src={image.url} alt={image.name} className="h-40 w-full object-contain" />
            <Button size="xs" variant="outline" onClick={() => downloadBlob(image.blob, image.name)}>{t.download}</Button>
          </figure>
        ))}
      </div>
    </>
  )
}
