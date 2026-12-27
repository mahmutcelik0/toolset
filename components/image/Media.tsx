"use client"

import { useState } from "react"
import { FileDrop, NumberField, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { uniqueNames, zip } from "@/lib/zip"

type T = Dictionary["components"]["more"]
const row = "flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm"

export function HeicToJpg({ t }: { t: T }) {
  const [results, setResults] = useState<{ name: string; blob: Blob }[]>([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async (files: File[]) => {
    if (busy || !files.length) return
    setBusy(true)
    setResults([])
    setError("")
    const done: typeof results = []
    const failed: string[] = []
    try {
      const { heicTo } = await import("heic-to")
      for (const file of files) {
        try {
          done.push({ name: file.name.replace(/\.[^.]+$/, "") + ".jpg", blob: await heicTo({ blob: file, type: "image/jpeg", quality: 0.92 }) })
        } catch {
          failed.push(file.name)
        }
      }
      const names = uniqueNames(done.map((item) => item.name))
      setResults(done.map((item, i) => ({ ...item, name: names[i] })))
      if (failed.length) setError(format(t.badHeic, { names: failed.join(", ") }))
    } catch {
      setError(t.engineFailed)
    } finally {
      setBusy(false)
    }
  }

  const all = async () => {
    const entries = await Promise.all(results.map(async (r) => ({ name: r.name, data: new Uint8Array(await r.blob.arrayBuffer()) })))
    downloadBlob(new Blob([zip(entries)], { type: "application/zip" }), "photos.zip")
  }

  return (
    <>
      <FileDrop label={t.dropHeic} accept=".heic,.heif,image/heic,image/heif" multiple onFiles={run} />
      {busy && <p role="status" className="text-xs text-muted-foreground">{t.working}</p>}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {results.length > 1 && <div className={toolbar}><Button variant="outline" onClick={all}>{t.downloadZip}</Button></div>}
      <ul className="flex flex-col gap-2" data-testid="result">
        {results.map((item) => (
          <li key={item.name} className={row}>
            <span className="min-w-0 flex-1 truncate">{item.name} · {formatBytes(item.blob.size)}</span>
            <Button size="xs" onClick={() => downloadBlob(item.blob, item.name)}>{t.download}</Button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function GifMaker({ t }: { t: T }) {
  const [files, setFiles] = useState<File[]>([])
  const [delay, setDelay] = useState(500)
  const [width, setWidth] = useState(480)
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const change = (next: File[]) => {
    if (result) URL.revokeObjectURL(result.url)
    setResult(null)
    setError("")
    setFiles(next)
  }

  const run = async () => {
    setBusy(true)
    change(files)
    try {
      const { GIFEncoder, quantize, applyPalette } = await import("gifenc")
      const gif = GIFEncoder()
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("2d", { willReadFrequently: true })!
      for (const [i, file] of files.entries()) {
        const bitmap = await createImageBitmap(file)
        // Boyutu ilk görsel belirler; diğerleri içine sığdırılır
        if (!i) {
          canvas.width = Math.min(width, bitmap.width)
          canvas.height = Math.max(1, Math.round((canvas.width * bitmap.height) / bitmap.width))
        }
        context.fillStyle = "#fff"
        context.fillRect(0, 0, canvas.width, canvas.height)
        const scale = Math.min(canvas.width / bitmap.width, canvas.height / bitmap.height)
        const [w, h] = [bitmap.width * scale, bitmap.height * scale]
        context.drawImage(bitmap, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
        bitmap.close()
        const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
        const palette = quantize(data, 256)
        gif.writeFrame(applyPalette(data, palette), canvas.width, canvas.height, { palette, delay })
      }
      gif.finish()
      const blob = new Blob([gif.bytes()], { type: "image/gif" })
      setResult({ blob, url: URL.createObjectURL(blob) })
    } catch {
      setError(t.badImages)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropFrames} accept="image/*" multiple onFiles={(next) => { if (!busy) change([...files, ...next]) }} />
      <ul className="flex flex-col gap-2">
        {files.map((file, i) => (
          <li key={i} className={row}>
            <span className="min-w-0 flex-1 truncate">{i + 1}. {file.name}</span>
            <Button size="xs" variant="ghost" aria-label={t.remove} disabled={busy} onClick={() => change(files.filter((_, x) => x !== i))}>×</Button>
          </li>
        ))}
      </ul>
      <div className={toolbar}>
        <NumberField label={t.delay} value={delay} min={20} max={10000} onChange={setDelay} />
        <NumberField label={t.maxWidth} value={width} min={16} max={1200} onChange={setWidth} />
        <Button disabled={files.length < 2 || busy} onClick={run}>{t.createGif}</Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {result && (
        <figure className="flex flex-col items-center gap-2 rounded-xl bg-card p-3" data-testid="result">
          {/* eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen görsel */}
          <img src={result.url} alt="GIF" className="max-h-96 max-w-full" />
          <Button size="xs" onClick={() => downloadBlob(result.blob, "animation.gif")}>{t.download} · {formatBytes(result.blob.size)}</Button>
        </figure>
      )}
    </>
  )
}
