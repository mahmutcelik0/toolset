"use client"

import { useEffect, useState } from "react"
import { Check, FileDrop, NumberField, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

export type ImageMode = "compress" | "webp" | "resize"

interface Source {
  file: File
  width: number
  height: number
  url: string
}

interface Result {
  blob: Blob
  url: string
  width: number
  height: number
  name: string
}

const EXTENSION: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }
const MAX_SIDE = 10_000

async function render(source: Source, width: number, height: number, type: string, quality: number): Promise<Blob | null> {
  const bitmap = await createImageBitmap(source.file)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")!
  // JPEG saydamlık tutmaz; siyah yerine beyaz zemin
  if (type === "image/jpeg") {
    context.fillStyle = "#fff"
    context.fillRect(0, 0, width, height)
  }
  context.imageSmoothingQuality = "high"
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  // Desteklenmeyen biçimde tarayıcı sessizce PNG döndürür
  return blob?.type === type ? blob : null
}

export default function ImageTool({ mode, t }: { mode: ImageMode; t: Dictionary["components"]["image"] }) {
  const [source, setSource] = useState<Source | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [quality, setQuality] = useState(mode === "webp" ? 85 : 75)
  const [type, setType] = useState("image/webp")
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [lock, setLock] = useState(true)

  // Önizleme adresleri değişince eskiler bellekten atılır
  useEffect(() => () => { if (source) URL.revokeObjectURL(source.url) }, [source])
  useEffect(() => () => { if (result) URL.revokeObjectURL(result.url) }, [result])

  const load = async (file: File | undefined) => {
    if (!file) return
    setResult(null)
    setError("")
    try {
      const bitmap = await createImageBitmap(file)
      const { width, height } = bitmap
      bitmap.close()
      setSource({ file, width, height, url: URL.createObjectURL(file) })
      setSize({ width, height })
    } catch {
      setSource(null)
      setError(t.notImage)
    }
  }

  const run = async () => {
    if (!source) return
    setBusy(true)
    setResult(null)
    setError("")
    const target = mode === "webp" ? "image/webp" : mode === "resize" ? (EXTENSION[source.file.type] ? source.file.type : "image/png") : type
    const { width, height } = mode === "resize" ? size : source
    try {
      const blob = await render(source, width, height, target, quality / 100)
      if (!blob) return setError(t.unsupported)
      const base = source.file.name.replace(/\.[^.]+$/, "")
      const suffix = mode === "resize" ? `-${width}x${height}` : mode === "compress" ? "-min" : ""
      setResult({ blob, url: URL.createObjectURL(blob), width, height, name: `${base}${suffix}.${EXTENSION[target]}` })
    } catch {
      setError(t.failed)
    } finally {
      setBusy(false)
    }
  }

  const resize = (side: "width" | "height", value: number) => {
    setResult(null)
    if (!lock || !source) return setSize({ ...size, [side]: value })
    const ratio = source.width / source.height
    setSize(side === "width" ? { width: value, height: Math.max(1, Math.round(value / ratio)) } : { height: value, width: Math.max(1, Math.round(value * ratio)) })
  }

  const change = source && result ? Math.round((1 - result.blob.size / source.file.size) * 100) : 0

  return (
    <>
      <FileDrop label={t.drop} accept="image/*" onFiles={([file]) => load(file)} />
      <p className="text-xs text-muted-foreground">{t.privacy}</p>

      <div className={toolbar}>
        <Button disabled={!source || busy} onClick={run}>{mode === "compress" ? t.compress : mode === "webp" ? t.toWebp : t.resize}</Button>
        {mode === "compress" && (
          <NativeSelect aria-label={t.outputFormat} value={type} onChange={(e) => { setType(e.target.value); setResult(null) }}>
            <NativeSelectOption value="image/webp">WebP</NativeSelectOption>
            <NativeSelectOption value="image/jpeg">JPEG</NativeSelectOption>
          </NativeSelect>
        )}
        {mode === "resize" ? (
          <>
            <NumberField label={t.width} value={size.width} min={1} max={MAX_SIDE} onChange={(v) => resize("width", v)} />
            <NumberField label={t.height} value={size.height} min={1} max={MAX_SIDE} onChange={(v) => resize("height", v)} />
            <Check label={t.keepRatio} checked={lock} onChange={setLock} />
          </>
        ) : (
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {format(t.quality, { value: quality })}
            <input type="range" min={10} max={100} value={quality} onChange={(e) => { setQuality(Number(e.target.value)); setResult(null) }} className="accent-primary" />
          </label>
        )}
      </div>

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

      {source && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <figure className="flex flex-col gap-2 rounded-xl bg-card p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- yerel dosya önizlemesi */}
            <img src={source.url} alt={t.original} className="max-h-80 w-full object-contain" />
            <figcaption className="text-xs text-muted-foreground">{t.original}: {source.width} × {source.height} · {formatBytes(source.file.size)}</figcaption>
          </figure>
          {result && (
            <figure className="flex flex-col gap-2 rounded-xl bg-card p-3" data-testid="result">
              {/* eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen görsel */}
              <img src={result.url} alt={t.result} className="max-h-80 w-full object-contain" />
              <figcaption className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{t.result}: {result.width} × {result.height} · {formatBytes(result.blob.size)}</span>
                <span className={change >= 0 ? "text-success" : "text-warning"}>
                  {change >= 0 ? format(t.smaller, { percent: change }) : format(t.larger, { percent: -change })}
                </span>
                <Button size="xs" className="ml-auto" onClick={() => downloadBlob(result.blob, result.name)}>{t.download}</Button>
              </figcaption>
            </figure>
          )}
        </div>
      )}
    </>
  )
}
