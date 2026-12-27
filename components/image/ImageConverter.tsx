"use client"

import { useState } from "react"
import { FileDrop, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { EXTENSION, renderImage } from "@/lib/canvas"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { uniqueNames, zip } from "@/lib/zip"

export default function ImageConverter({ t, initialType = "image/jpeg" }: { t: Dictionary["components"]["image"]; initialType?: string }) {
  const [files, setFiles] = useState<File[]>([])
  const [type, setType] = useState(initialType)
  const [quality, setQuality] = useState(92)
  const [results, setResults] = useState<{ name: string; blob: Blob }[]>([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const reset = () => { setResults([]); setError("") }

  const run = async () => {
    setBusy(true)
    reset()
    const done: { name: string; blob: Blob }[] = []
    const failed: string[] = []
    // Sırayla: büyük görseller aynı anda çözülürse bellek taşar
    for (const file of files) {
      try {
        const output = await renderImage(file, type, quality / 100)
        if (!output) { setError(t.unsupported); break }
        done.push({ name: `${file.name.replace(/\.[^.]+$/, "")}.${EXTENSION[type]}`, blob: output.blob })
      } catch {
        failed.push(file.name)
      }
    }
    const names = uniqueNames(done.map((item) => item.name))
    setResults(done.map((item, i) => ({ ...item, name: names[i] })))
    if (failed.length) setError(format(t.skipped, { names: failed.join(", ") }))
    setBusy(false)
  }

  const downloadAll = async () => {
    const entries = await Promise.all(results.map(async (item) => ({ name: item.name, data: new Uint8Array(await item.blob.arrayBuffer()) })))
    downloadBlob(new Blob([zip(entries)], { type: "application/zip" }), "images.zip")
  }

  return (
    <>
      <FileDrop label={t.dropMany} accept="image/*" multiple onFiles={(next) => { if (next.length && !busy) { setFiles(next); reset() } }} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>
      <div className={toolbar}>
        <NativeSelect aria-label={t.outputFormat} value={type} disabled={busy} onChange={(e) => { setType(e.target.value); reset() }}>
          <NativeSelectOption value="image/jpeg">JPG</NativeSelectOption>
          <NativeSelectOption value="image/png">PNG</NativeSelectOption>
          <NativeSelectOption value="image/webp">WebP</NativeSelectOption>
        </NativeSelect>
        {type !== "image/png" && (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {format(t.quality, { value: quality })}
            <input type="range" min={10} max={100} value={quality} disabled={busy} onChange={(e) => { setQuality(Number(e.target.value)); reset() }} className="accent-primary" />
          </label>
        )}
        <Button disabled={!files.length || busy} onClick={run}>{t.convert}</Button>
        {results.length > 1 && <Button variant="outline" onClick={downloadAll}>{t.downloadZip}</Button>}
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {!results.length && files.map((file, i) => (
        <p key={i} className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>
      ))}
      <ul className="flex flex-col gap-2" data-testid="result">
        {results.map((item) => (
          <li key={item.name} className="flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{item.name} · {formatBytes(item.blob.size)}</span>
            <Button size="xs" onClick={() => downloadBlob(item.blob, item.name)}>{t.download}</Button>
          </li>
        ))}
      </ul>
    </>
  )
}
