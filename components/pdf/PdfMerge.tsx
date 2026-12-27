"use client"

import { useRef, useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { mergePages, moveItem, type PageRef } from "@/lib/pdfMerge"

interface Source {
  id: number
  name: string
  size: number
  bytes: ArrayBuffer
  pages: number
}

let nextId = 0
const keyOf = (ref: PageRef) => `${ref.file}:${ref.page}`

/** Küçük sayfa önizlemeleri; her biri hazır oldukça bildirilir */
async function renderThumbnails(file: Source, onPage: (key: string, src: string) => void) {
  const { loadPdfjs, pdfjsOptions } = await import("@/lib/pdfCompress")
  const task = (await loadPdfjs()).getDocument(pdfjsOptions(file.bytes))
  try {
    const pdf = await task.promise
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: 200 / Math.max(size.width, size.height) })
      const canvas = document.createElement("canvas")
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await page.render({ canvas, viewport, background: "#fff" }).promise
      onPage(keyOf({ file: file.id, page: number - 1 }), canvas.toDataURL("image/jpeg", 0.7))
    }
  } finally {
    await task.destroy()
  }
}

export default function PdfMerge({ t }: { t: Dictionary["components"]["pdf"] }) {
  const [files, setFiles] = useState<Source[]>([])
  const [pages, setPages] = useState<PageRef[]>([])
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: t.mergeHint })
  const dragged = useRef<number | null>(null)

  const change = (next: PageRef[]) => {
    setPages(next)
    setStatus({ type: "idle", msg: t.mergeHint })
  }

  const add = async (selected: File[]) => {
    setBusy(true)
    const { PDFDocument } = await import("pdf-lib")
    const loaded: Source[] = []
    let failed = ""
    for (const file of selected) {
      try {
        const bytes = await file.arrayBuffer()
        const pdf = await PDFDocument.load(bytes)
        loaded.push({ id: nextId++, name: file.name, size: file.size, bytes, pages: pdf.getPageCount() })
      } catch (error) {
        failed = format(/encrypt/i.test((error as Error).message) ? t.encrypted : t.invalidFile, { name: file.name })
      }
    }
    setFiles((current) => [...current, ...loaded])
    setPages((current) => [...current, ...loaded.flatMap((f) => Array.from({ length: f.pages }, (_, page) => ({ file: f.id, page })))])
    setStatus(failed ? { type: "error", msg: failed } : { type: "idle", msg: t.mergeHint })
    setBusy(false)
    // Önizleme çizilemese de sayfa listede kalır ve birleştirilebilir
    for (const file of loaded) await renderThumbnails(file, (key, src) => setThumbs((current) => ({ ...current, [key]: src }))).catch(() => {})
  }

  // Dosyayı taşımak onun tüm sayfalarını birlikte taşır
  const moveFile = (index: number, step: number) => {
    const next = moveItem(files, index, index + step)
    const rank = new Map(next.map((f, i) => [f.id, i]))
    setFiles(next)
    change([...pages].sort((a, b) => rank.get(a.file)! - rank.get(b.file)!))
  }

  const removeFile = (id: number) => {
    setFiles(files.filter((f) => f.id !== id))
    change(pages.filter((p) => p.file !== id))
  }

  const merge = async () => {
    setBusy(true)
    try {
      const output = await mergePages(new Map(files.map((f) => [f.id, f.bytes])), pages)
      downloadBlob(new Blob([new Uint8Array(output)], { type: "application/pdf" }), "merged.pdf")
      setStatus({ type: "ok", msg: format(t.merged, { pages: pages.length }) })
    } catch {
      setStatus({ type: "error", msg: t.failed })
    }
    setBusy(false)
  }

  return (
    <>
      <FileDrop label={t.dropMany} accept="application/pdf,.pdf" multiple onFiles={add} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      <p role="status" className={`text-xs ${status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"}`}>{status.msg}</p>

      {files.length > 0 && (
        <ul className="flex flex-col gap-2" data-testid="files">
          {files.map((file, index) => (
            <li key={file.id} className="flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{index + 1}. {file.name}</span>
              <span className="text-xs text-muted-foreground">{format(t.pageCount, { count: file.pages })} · {formatBytes(file.size)}</span>
              <Button variant="outline" size="icon-xs" aria-label={t.moveUp} disabled={index === 0} onClick={() => moveFile(index, -1)}>↑</Button>
              <Button variant="outline" size="icon-xs" aria-label={t.moveDown} disabled={index === files.length - 1} onClick={() => moveFile(index, 1)}>↓</Button>
              <Button variant="outline" size="icon-xs" aria-label={t.remove} onClick={() => removeFile(file.id)}>×</Button>
            </li>
          ))}
        </ul>
      )}

      <div className={toolbar}>
        <Button disabled={!pages.length || busy} onClick={merge}>{t.merge}</Button>
        {pages.length > 0 && <span className="text-xs text-muted-foreground">{format(t.pageCount, { count: pages.length })}</span>}
      </div>

      {pages.length > 0 && (
        <>
          <p className="text-xs text-muted-foreground">{t.orderHint}</p>
          <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {pages.map((ref, index) => {
              const file = files.findIndex((f) => f.id === ref.file)
              const label = format(t.pageLabel, { file: file + 1, page: ref.page + 1 })
              return (
                <li
                  key={keyOf(ref)}
                  draggable
                  onDragStart={(e) => { dragged.current = index; e.dataTransfer.setData("text/plain", label); e.dataTransfer.effectAllowed = "move" }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); if (dragged.current !== null) change(moveItem(pages, dragged.current, index)); dragged.current = null }}
                  onDragEnd={() => { dragged.current = null }}
                  className="flex cursor-grab flex-col gap-2 rounded-lg border border-border bg-card p-2"
                >
                  <div className="flex h-36 items-center justify-center">
                    {thumbs[keyOf(ref)] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- tarayıcıda çizilen önizleme
                      <img src={thumbs[keyOf(ref)]} alt={label} draggable={false} className="max-h-full max-w-full border border-border" />
                    ) : (
                      <span className="text-2xl text-muted-foreground">{ref.page + 1}</span>
                    )}
                  </div>
                  <span className="truncate text-center text-xs text-muted-foreground">{label}</span>
                  <div className="flex justify-center gap-1">
                    <Button variant="outline" size="icon-xs" aria-label={`${t.moveEarlier}: ${label}`} disabled={index === 0} onClick={() => change(moveItem(pages, index, index - 1))}>←</Button>
                    <Button variant="outline" size="icon-xs" aria-label={`${t.moveLater}: ${label}`} disabled={index === pages.length - 1} onClick={() => change(moveItem(pages, index, index + 1))}>→</Button>
                    <Button variant="outline" size="icon-xs" aria-label={`${t.remove}: ${label}`} onClick={() => change(pages.filter((_, i) => i !== index))}>×</Button>
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </>
  )
}
