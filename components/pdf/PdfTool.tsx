"use client"

import { useState } from "react"
import { FileDrop, formatBytes, inputClass, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { parsePageRange } from "@/lib/range"

interface Item {
  id: number
  name: string
  size: number
  bytes: ArrayBuffer
  pages: number
}

let nextId = 0

async function createPdf(source: ArrayBuffer[], pages?: number[]) {
  const { PDFDocument } = await import("pdf-lib")
  const output = await PDFDocument.create()
  for (const bytes of source) {
    const input = await PDFDocument.load(bytes)
    const copied = await output.copyPages(input, pages ?? input.getPageIndices())
    copied.forEach((page) => output.addPage(page))
  }
  return new Blob([new Uint8Array(await output.save())], { type: "application/pdf" })
}

export default function PdfTool({ mode, t }: { mode: "merge" | "split"; t: Dictionary["components"]["pdf"] }) {
  const merging = mode === "merge"
  const [items, setItems] = useState<Item[]>([])
  const [range, setRange] = useState("1")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: merging ? t.mergeHint : t.splitHint })

  const add = async (files: File[]) => {
    setBusy(true)
    const { PDFDocument } = await import("pdf-lib")
    const loaded: Item[] = []
    let failed = ""
    for (const file of files) {
      try {
        const bytes = await file.arrayBuffer()
        const pdf = await PDFDocument.load(bytes)
        loaded.push({ id: nextId++, name: file.name, size: file.size, bytes, pages: pdf.getPageCount() })
      } catch (error) {
        failed = format(/encrypt/i.test((error as Error).message) ? t.encrypted : t.invalidFile, { name: file.name })
      }
    }
    setItems((current) => (merging ? [...current, ...loaded] : loaded.length ? [loaded[0]] : current))
    if (!merging && loaded[0]) setRange(loaded[0].pages > 1 ? `1-${loaded[0].pages}` : "1")
    setStatus(failed ? { type: "error", msg: failed } : { type: "idle", msg: merging ? t.mergeHint : t.splitHint })
    setBusy(false)
  }

  const move = (index: number, step: number) => {
    const next = [...items]
    ;[next[index], next[index + step]] = [next[index + step], next[index]]
    setItems(next)
  }

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    try {
      await action()
    } catch {
      setStatus({ type: "error", msg: t.failed })
    }
    setBusy(false)
  }

  const merge = () =>
    run(async () => {
      downloadBlob(await createPdf(items.map((i) => i.bytes)), "merged.pdf")
      setStatus({ type: "ok", msg: format(t.merged, { pages: items.reduce((n, i) => n + i.pages, 0) }) })
    })

  const extract = () =>
    run(async () => {
      const [item] = items
      const pages = parsePageRange(range, item.pages)
      if (!pages) return setStatus({ type: "error", msg: format(t.badRange, { pages: item.pages }) })
      downloadBlob(await createPdf([item.bytes], pages), item.name.replace(/\.pdf$/i, "") + "-pages.pdf")
      setStatus({ type: "ok", msg: format(t.extracted, { pages: pages.length }) })
    })

  return (
    <>
      <FileDrop label={merging ? t.dropMany : t.dropOne} accept="application/pdf,.pdf" multiple={merging} onFiles={add} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      <p role="status" className={`text-xs ${status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"}`}>{status.msg}</p>

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item, index) => (
            <li key={item.id} className="flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="text-xs text-muted-foreground">{format(t.pageCount, { count: item.pages })} · {formatBytes(item.size)}</span>
              {merging && (
                <>
                  <Button variant="outline" size="icon-xs" aria-label={t.moveUp} disabled={index === 0} onClick={() => move(index, -1)}>↑</Button>
                  <Button variant="outline" size="icon-xs" aria-label={t.moveDown} disabled={index === items.length - 1} onClick={() => move(index, 1)}>↓</Button>
                </>
              )}
              <Button variant="outline" size="icon-xs" aria-label={t.remove} onClick={() => setItems(items.filter((i) => i.id !== item.id))}>×</Button>
            </li>
          ))}
        </ul>
      )}

      <div className={toolbar}>
        {merging ? (
          <Button disabled={items.length < 2 || busy} onClick={merge}>{t.merge}</Button>
        ) : (
          <>
            <label className="flex flex-1 items-center gap-2 text-xs whitespace-nowrap text-muted-foreground">
              {t.pages}
              <input value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5" className={inputClass} />
            </label>
            <Button disabled={!items.length || busy} onClick={extract}>{t.extract}</Button>
          </>
        )}
      </div>
    </>
  )
}
