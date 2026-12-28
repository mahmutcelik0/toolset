"use client"

import { useRef, useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { fixDocument, preparePages } from "@/lib/docxLayout"

export default function WordToPdf({ t }: { t: Dictionary["components"]["pdf"] }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: t.wordToPdfHint })

  const open = async (next: File) => {
    const doc = frame.current?.contentDocument
    if (!doc) return
    setFile(next)
    setReady(false)
    setStatus({ type: "idle", msg: t.working })
    doc.head.replaceChildren()
    doc.body.replaceChildren()
    try {
      const { parseAsync, renderDocument } = await import("docx-preview")
      // altChunk (belgeye gömülü HTML) kapalı: yabancı dosyadan sayfa içeriği gelmesin
      const options = { inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: false, useBase64URL: true, renderAltChunks: false }
      const parsed = await parseAsync(next, options)
      const numbered = fixDocument(parsed)
      doc.body.append(...await renderDocument(parsed, options))
      // Kütüphanenin stilleri de gövdeye gelir; hepsi çerçevenin kendi belgesinde kalır
      const sections = [...doc.querySelectorAll<HTMLElement>("section.docx")]
      const page = sections[0]
      if (!page) throw new Error("empty")
      const print = doc.createElement("style")
      print.textContent = preparePages(doc, sections, numbered)
      doc.head.append(print)
      doc.body.style.margin = "0"
      // Dar ekranda sayfa önizlemeye sığsın
      doc.body.style.zoom = String(Math.min(1, frame.current!.clientWidth / (page.offsetWidth + 60)))
      setReady(true)
      setStatus({ type: "ok", msg: t.wordPdfReady })
    } catch {
      doc.body.replaceChildren()
      setStatus({ type: "error", msg: format(t.invalidWord, { name: next.name }) })
    }
  }

  const save = () => {
    const view = frame.current?.contentWindow
    if (!view || !file) return
    // Tarayıcı, PDF için dosya adını sayfa başlığından önerir
    const name = file.name.replace(/\.docx$/i, "")
    const title = document.title
    view.document.title = name
    document.title = name
    view.focus()
    view.print()
    setTimeout(() => { document.title = title }, 1000)
  }

  const color = { idle: "text-muted-foreground", ok: "text-success", error: "text-destructive" }[status.type]

  return (
    <>
      <FileDrop label={t.dropWord} accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onFiles={([next]) => { if (next) open(next) }} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        <Button disabled={!ready} onClick={save}>{t.savePdf}</Button>
      </div>
      <p role="status" className={`text-xs ${color}`}>{status.msg}</p>
      {/* Betik çalıştırmayan ayrı çerçeve: belge sitenin stillerinden ayrı kalır ve yalnızca o yazdırılır */}
      <iframe ref={frame} title={t.previewTitle} sandbox="allow-same-origin allow-modals" className={`w-full rounded-xl border bg-white ${ready ? "h-[70vh]" : "invisible h-0 border-0"}`} />
    </>
  )
}
