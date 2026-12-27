"use client"

import { useState } from "react"
import { FileDrop, formatBytes, inputClass, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { parsePageRange } from "@/lib/range"

interface Item {
  name: string
  size: number
  bytes: ArrayBuffer
  pages: number
}

async function extractPages(source: ArrayBuffer, pages: number[]) {
  const { PDFDocument } = await import("pdf-lib")
  const output = await PDFDocument.create()
  const copied = await output.copyPages(await PDFDocument.load(source), pages)
  copied.forEach((page) => output.addPage(page))
  return new Blob([new Uint8Array(await output.save())], { type: "application/pdf" })
}

export default function PdfSplit({ t }: { t: Dictionary["components"]["pdf"] }) {
  const [item, setItem] = useState<Item | null>(null)
  const [range, setRange] = useState("1")
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: t.splitHint })

  const open = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const { PDFDocument } = await import("pdf-lib")
      const bytes = await file.arrayBuffer()
      const pages = (await PDFDocument.load(bytes)).getPageCount()
      setItem({ name: file.name, size: file.size, bytes, pages })
      setRange(pages > 1 ? `1-${pages}` : "1")
      setStatus({ type: "idle", msg: t.splitHint })
    } catch (error) {
      setStatus({ type: "error", msg: format(/encrypt/i.test((error as Error).message) ? t.encrypted : t.invalidFile, { name: file.name }) })
    }
    setBusy(false)
  }

  const extract = async () => {
    const pages = parsePageRange(range, item!.pages)
    if (!pages) return setStatus({ type: "error", msg: format(t.badRange, { pages: item!.pages }) })
    setBusy(true)
    try {
      downloadBlob(await extractPages(item!.bytes, pages), item!.name.replace(/\.pdf$/i, "") + "-pages.pdf")
      setStatus({ type: "ok", msg: format(t.extracted, { pages: pages.length }) })
    } catch {
      setStatus({ type: "error", msg: t.failed })
    }
    setBusy(false)
  }

  return (
    <>
      <FileDrop label={t.dropOne} accept="application/pdf,.pdf" onFiles={([file]) => open(file)} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      <p role="status" className={`text-xs ${status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"}`}>{status.msg}</p>

      {item && (
        <p className="flex justify-between gap-3 rounded-lg bg-card px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{item.name}</span>
          <span className="text-xs text-muted-foreground">{format(t.pageCount, { count: item.pages })} · {formatBytes(item.size)}</span>
        </p>
      )}

      <div className={toolbar}>
        <label className="flex flex-1 items-center gap-2 text-xs whitespace-nowrap text-muted-foreground">
          {t.pages}
          <input value={range} onChange={(e) => setRange(e.target.value)} placeholder="1-3, 5" className={inputClass} />
        </label>
        <Button disabled={!item || busy} onClick={extract}>{t.extract}</Button>
      </div>
    </>
  )
}
