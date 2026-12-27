"use client"

import { useEffect, useState } from "react"
import { FileDrop, formatBytes, inputClass, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { diffSequence, type DiffPart } from "@/lib/diff"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { zip } from "@/lib/zip"

type T = Dictionary["components"]["more"]
const fileLine = "truncate rounded-lg bg-card px-3 py-2 text-sm"

export function PdfPassword({ mode, t }: { mode: "protect" | "unlock"; t: T }) {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState("")
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (!file) return
    setBusy(true)
    setStatus(null)
    try {
      const qpdf = await import("@/lib/qpdf")
      const output = await (mode === "protect" ? qpdf.protectPdf : qpdf.unlockPdf)(new Uint8Array(await file.arrayBuffer()), password)
      downloadBlob(new Blob([output], { type: "application/pdf" }), file.name.replace(/\.pdf$/i, "") + (mode === "protect" ? "-protected.pdf" : "-unlocked.pdf"))
      setStatus({ ok: true, msg: t.done })
    } catch (error) {
      setStatus({ ok: false, msg: (error as Error).message === "password" ? t.wrongPassword : format(t.badPdf, { name: file.name }) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropPdf} accept="application/pdf,.pdf" onFiles={([next]) => { if (next && !busy) { setFile(next); setStatus(null) } }} />
      {file && <p className={fileLine}>{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        <input type="password" autoComplete="off" aria-label={t.password} placeholder={t.password} value={password} onChange={(e) => { setPassword(e.target.value); setStatus(null) }} className={`${inputClass} max-w-64`} />
        <Button disabled={!file || busy || (mode === "protect" && !password)} onClick={run}>{mode === "protect" ? t.protect : t.unlock}</Button>
      </div>
      {status && <p role="status" className={`text-xs ${status.ok ? "text-success" : "text-destructive"}`}>{status.msg}</p>}
    </>
  )
}

export function PdfImages({ t }: { t: T }) {
  const [images, setImages] = useState<{ name: string; blob: Blob; url: string }[]>([])
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => () => images.forEach((image) => URL.revokeObjectURL(image.url)), [images])

  const run = async (file: File | undefined) => {
    if (!file || busy) return
    setBusy(true)
    setImages([])
    setStatus(t.working)
    try {
      const { extractImages } = await import("@/lib/pdfImages")
      const found = await extractImages(await file.arrayBuffer())
      setImages(found.map((item) => ({ ...item, url: URL.createObjectURL(item.blob) })))
      setStatus(found.length ? format(t.imagesFound, { count: found.length }) : t.noImages)
    } catch {
      setStatus(format(t.badPdf, { name: file.name }))
    } finally {
      setBusy(false)
    }
  }

  const all = async () => {
    const entries = await Promise.all(images.map(async (i) => ({ name: i.name, data: new Uint8Array(await i.blob.arrayBuffer()) })))
    downloadBlob(new Blob([zip(entries)], { type: "application/zip" }), "images.zip")
  }

  return (
    <>
      <FileDrop label={t.dropPdf} accept="application/pdf,.pdf" onFiles={([file]) => run(file)} />
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
      {images.length > 1 && <div className={toolbar}><Button variant="outline" onClick={all}>{t.downloadZip}</Button></div>}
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

export function PdfCompare({ t }: { t: T }) {
  const [first, setFirst] = useState<File | null>(null)
  const [second, setSecond] = useState<File | null>(null)
  const [parts, setParts] = useState<DiffPart[] | null>(null)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)

  const pick = (set: (file: File) => void) => ([file]: File[]) => {
    if (file && !busy) { set(file); setParts(null); setStatus("") }
  }

  const run = async () => {
    setBusy(true)
    setParts(null)
    setStatus(t.working)
    try {
      const { pdfPageTexts } = await import("@/lib/pdfExtract")
      const [a, b] = await Promise.all([first!, second!].map(async (f) => (await pdfPageTexts(await f.arrayBuffer())).join("\n")))
      if (!a.trim() && !b.trim()) return setStatus(t.noText)
      const result = diffSequence(a.split("\n"), b.split("\n"))
      const changes = result.filter((p) => p.type !== "unchanged").length
      setParts(result)
      setStatus(changes ? format(t.changes, { count: changes }) : t.identical)
    } catch {
      setStatus(t.compareFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {([[first, setFirst, t.dropFirst], [second, setSecond, t.dropSecond]] as const).map(([file, set, label], i) => (
          <div key={i} className="flex flex-col gap-2">
            <FileDrop label={label} accept="application/pdf,.pdf" onFiles={pick(set)} />
            {file && <p className={fileLine}>{file.name}</p>}
          </div>
        ))}
      </div>
      <div className={toolbar}>
        <Button disabled={!first || !second || busy} onClick={run}>{t.compare}</Button>
      </div>
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
      {parts && (
        <pre className="max-h-[32rem] overflow-auto rounded-xl border bg-card p-4 font-mono text-sm whitespace-pre-wrap" data-testid="result">
          {parts.map((part, i) => (
            <div key={i} className={part.type === "added" ? "text-success" : part.type === "removed" ? "text-destructive line-through" : "text-muted-foreground"}>
              {part.type === "added" ? "+ " : part.type === "removed" ? "- " : "  "}{part.content}
            </div>
          ))}
        </pre>
      )}
    </>
  )
}
