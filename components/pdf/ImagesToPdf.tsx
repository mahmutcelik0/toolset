"use client"

import { useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { renderImage } from "@/lib/canvas"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { placeImage, type PageSize } from "@/lib/imagePage"

export default function ImagesToPdf({ t }: { t: Dictionary["components"]["pdf"] }) {
  const [items, setItems] = useState<{ id: number; file: File }[]>([])
  const [size, setSize] = useState<PageSize>("a4")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)

  const change = (next: typeof items) => { setItems(next); setStatus(null) }
  const add = (files: File[]) => {
    if (busy) return
    const start = Math.max(0, ...items.map((item) => item.id))
    change([...items, ...files.filter((f) => f.type.startsWith("image/")).map((file, i) => ({ id: start + i + 1, file }))])
  }
  const move = (index: number, step: number) => {
    const next = [...items]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    change(next)
  }

  const run = async () => {
    setBusy(true)
    setStatus({ ok: true, msg: t.working })
    let current = ""
    try {
      const { PDFDocument } = await import("pdf-lib")
      const pdf = await PDFDocument.create()
      for (const { file } of items) {
        current = file.name
        // Canvas'tan geçirmek telefon fotoğraflarının yönünü (EXIF) doğru uygular
        const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png"
        const output = await renderImage(file, type, 0.92)
        if (!output) throw new Error("canvas")
        const bytes = await output.blob.arrayBuffer()
        const image = type === "image/jpeg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes)
        const { page, box } = placeImage(output.width, output.height, size)
        pdf.addPage(page).drawImage(image, box)
      }
      downloadBlob(new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }), "images.pdf")
      setStatus({ ok: true, msg: format(t.merged, { pages: items.length }) })
    } catch {
      setStatus({ ok: false, msg: format(t.badImage, { name: current }) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropImages} accept="image/*" multiple onFiles={add} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      <ul className="flex flex-col gap-2">
        {items.map((item, i) => (
          <li key={item.id} className="flex items-center gap-2 rounded-lg bg-card px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{i + 1}. {item.file.name} · {formatBytes(item.file.size)}</span>
            <Button size="xs" variant="ghost" aria-label={t.moveUp} disabled={busy || i === 0} onClick={() => move(i, -1)}>↑</Button>
            <Button size="xs" variant="ghost" aria-label={t.moveDown} disabled={busy || i === items.length - 1} onClick={() => move(i, 1)}>↓</Button>
            <Button size="xs" variant="ghost" aria-label={t.remove} disabled={busy} onClick={() => change(items.filter((x) => x.id !== item.id))}>×</Button>
          </li>
        ))}
      </ul>
      <div className={toolbar}>
        <NativeSelect aria-label={t.pageSize} value={size} disabled={busy} onChange={(e) => { setSize(e.target.value as PageSize); setStatus(null) }}>
          <NativeSelectOption value="a4">A4</NativeSelectOption>
          <NativeSelectOption value="letter">Letter</NativeSelectOption>
          <NativeSelectOption value="fit">{t.fitImage}</NativeSelectOption>
        </NativeSelect>
        <Button disabled={!items.length || busy} onClick={run}>{t.createPdf}</Button>
      </div>
      {status && <p role="status" className={`text-xs ${status.ok ? "text-success" : "text-destructive"}`}>{status.msg}</p>}
    </>
  )
}
