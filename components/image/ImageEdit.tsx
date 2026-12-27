"use client"

import { useEffect, useRef, useState } from "react"
import { FileDrop, NumberField, copyText, formatBytes, inputClass, outputArea, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { EXTENSION, renderImage } from "@/lib/canvas"
import { downloadBlob } from "@/lib/download"
import { fitToSize } from "@/lib/fit"
import { ico } from "@/lib/ico"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { colorFormats } from "@/lib/transforms"
import { zip } from "@/lib/zip"

type T = Dictionary["components"]["extra"]

const baseName = (file: File) => file.name.replace(/\.[^.]+$/, "")
const outputType = (file: File) => (EXTENSION[file.type] ? file.type : "image/png")

const toBlob = (canvas: HTMLCanvasElement, type: string, quality = 0.92) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("canvas"))), type, quality))

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width))
  canvas.height = Math.max(1, Math.round(height))
  return { canvas, context: canvas.getContext("2d")! }
}

/** Tek görsel seçimi: çözülmüş boyut, önizleme adresi ve hata */
function useImage(t: T) {
  const [image, setImage] = useState<{ file: File; bitmap: ImageBitmap; url: string } | null>(null)
  const [error, setError] = useState("")

  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url) }, [image])

  const load = async ([file]: File[]) => {
    if (!file) return
    setError("")
    try {
      setImage({ file, bitmap: await createImageBitmap(file), url: URL.createObjectURL(file) })
    } catch {
      setImage(null)
      setError(t.notImage)
    }
  }

  const drop = (
    <>
      <FileDrop label={t.dropImage} accept="image/*" onFiles={load} />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </>
  )
  return { image, drop }
}

/** Çizimi canlı gösterir; indirme aynı tuvalden yapılır */
function Preview({ draw, name, type, t, deps }: { draw: () => HTMLCanvasElement; name: string; type: string; t: T; deps: unknown[] }) {
  const [result, setResult] = useState<{ blob: Blob; url: string } | null>(null)

  useEffect(() => {
    let current = true
    let url = ""
    const timer = setTimeout(async () => {
      const blob = await toBlob(draw(), type)
      if (!current) return
      url = URL.createObjectURL(blob)
      setResult({ blob, url })
    }, 150)
    return () => { current = false; clearTimeout(timer); if (url) URL.revokeObjectURL(url) }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  if (!result) return null
  return (
    <figure className="flex flex-col gap-2 rounded-xl bg-card p-3" data-testid="result">
      {/* eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen görsel */}
      <img src={result.url} alt={t.result} className="max-h-96 w-full object-contain" />
      <figcaption className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>{formatBytes(result.blob.size)}</span>
        <Button size="xs" className="ml-auto" onClick={() => downloadBlob(result.blob, name)}>{t.download}</Button>
      </figcaption>
    </figure>
  )
}

export function RotateImage({ t }: { t: T }) {
  const { image, drop } = useImage(t)
  const [turn, setTurn] = useState(90)
  const [flip, setFlip] = useState({ x: false, y: false })

  const draw = () => {
    const { bitmap, file } = image!
    const side = turn % 180 !== 0
    const { canvas, context } = canvasOf(side ? bitmap.height : bitmap.width, side ? bitmap.width : bitmap.height)
    if (outputType(file) === "image/jpeg") { context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height) }
    context.translate(canvas.width / 2, canvas.height / 2)
    context.scale(flip.x ? -1 : 1, flip.y ? -1 : 1)
    context.rotate((turn * Math.PI) / 180)
    context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2)
    return canvas
  }

  return (
    <>
      {drop}
      <div className={toolbar}>
        <Button variant="outline" disabled={!image} onClick={() => setTurn((turn + 270) % 360)}>{t.rotateLeft}</Button>
        <Button variant="outline" disabled={!image} onClick={() => setTurn((turn + 90) % 360)}>{t.rotateRight}</Button>
        <Button variant="outline" disabled={!image} onClick={() => setFlip({ ...flip, x: !flip.x })}>{t.flipHorizontal}</Button>
        <Button variant="outline" disabled={!image} onClick={() => setFlip({ ...flip, y: !flip.y })}>{t.flipVertical}</Button>
      </div>
      {image && <Preview t={t} draw={draw} type={outputType(image.file)} name={`${baseName(image.file)}-rotated.${EXTENSION[outputType(image.file)]}`} deps={[image, turn, flip]} />}
    </>
  )
}

export function CropImage({ t }: { t: T }) {
  const { image, drop } = useImage(t)
  // Seçim yalnızca yapıldığı görsel için geçerlidir; yeni görselde tamamı seçili gelir
  const [selection, setSelection] = useState<{ url: string; box: { x: number; y: number; width: number; height: number } } | null>(null)
  const box = selection && selection.url === image?.url ? selection.box : { x: 0, y: 0, width: image?.bitmap.width ?? 1, height: image?.bitmap.height ?? 1 }
  const setBox = (next: typeof box) => setSelection({ url: image!.url, box: next })
  const start = useRef<{ x: number; y: number } | null>(null)

  // İşaretçi konumunu görselin gerçek piksellerine çevirir
  const point = (e: React.PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clamp = (v: number, max: number) => Math.round(Math.min(max, Math.max(0, v * max)))
    return { x: clamp((e.clientX - rect.left) / rect.width, image!.bitmap.width), y: clamp((e.clientY - rect.top) / rect.height, image!.bitmap.height) }
  }
  const select = (e: React.PointerEvent) => {
    if (!start.current) return
    const end = point(e)
    const [x, y] = [Math.min(start.current.x, end.x), Math.min(start.current.y, end.y)]
    const [width, height] = [Math.abs(end.x - start.current.x), Math.abs(end.y - start.current.y)]
    if (width && height) setBox({ x, y, width, height })
  }

  const draw = () => {
    const { canvas, context } = canvasOf(box.width, box.height)
    context.drawImage(image!.bitmap, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height)
    return canvas
  }
  const percent = (value: number, total: number) => `${(value / total) * 100}%`

  return (
    <>
      {drop}
      {image && (
        <>
          <p className="text-xs text-muted-foreground">{t.cropHint}</p>
          <div
            data-testid="crop-area"
            className="relative mx-auto w-fit cursor-crosshair touch-none overflow-hidden select-none"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = point(e) }}
            onPointerMove={select}
            onPointerUp={() => (start.current = null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- yerel dosya önizlemesi */}
            <img src={image.url} alt={t.original} draggable={false} className="block max-h-96 max-w-full" />
            <div
              className="pointer-events-none absolute border-2 border-primary shadow-[0_0_0_100vmax_rgba(0,0,0,0.5)]"
              style={{ left: percent(box.x, image.bitmap.width), top: percent(box.y, image.bitmap.height), width: percent(box.width, image.bitmap.width), height: percent(box.height, image.bitmap.height) }}
            />
          </div>
          <div className={toolbar}>
            <NumberField label="X" value={box.x} min={0} max={image.bitmap.width - 1} onChange={(x) => setBox({ ...box, x, width: Math.min(box.width, image.bitmap.width - x) })} />
            <NumberField label="Y" value={box.y} min={0} max={image.bitmap.height - 1} onChange={(y) => setBox({ ...box, y, height: Math.min(box.height, image.bitmap.height - y) })} />
            <NumberField label={t.width} value={box.width} min={1} max={image.bitmap.width - box.x} onChange={(width) => setBox({ ...box, width })} />
            <NumberField label={t.height} value={box.height} min={1} max={image.bitmap.height - box.y} onChange={(height) => setBox({ ...box, height })} />
          </div>
          <Preview t={t} draw={draw} type={outputType(image.file)} name={`${baseName(image.file)}-cropped.${EXTENSION[outputType(image.file)]}`} deps={[image, selection]} />
        </>
      )}
    </>
  )
}

export function WatermarkImage({ t }: { t: T }) {
  const { image, drop } = useImage(t)
  const [text, setText] = useState("© toolsetapp")
  const [position, setPosition] = useState("bottom")
  const [opacity, setOpacity] = useState(60)
  const [size, setSize] = useState(5)

  const draw = () => {
    const { bitmap } = image!
    const { canvas, context } = canvasOf(bitmap.width, bitmap.height)
    context.drawImage(bitmap, 0, 0)
    const font = Math.max(10, (bitmap.width * size) / 100)
    context.font = `bold ${font}px sans-serif`
    context.fillStyle = "#fff"
    context.strokeStyle = "rgba(0,0,0,0.6)"
    context.lineWidth = font / 12
    context.globalAlpha = opacity / 100
    context.textBaseline = "middle"
    const write = (x: number, y: number) => { context.strokeText(text, x, y); context.fillText(text, x, y) }
    if (position === "tile") {
      const step = context.measureText(text).width + font * 2
      context.translate(canvas.width / 2, canvas.height / 2)
      context.rotate(-Math.PI / 6)
      const reach = Math.hypot(canvas.width, canvas.height) / 2
      for (let y = -reach; y < reach; y += font * 4) for (let x = -reach; x < reach; x += step) write(x, y)
    } else {
      context.textAlign = position === "center" ? "center" : "right"
      if (position === "center") write(canvas.width / 2, canvas.height / 2)
      else write(canvas.width - font / 2, canvas.height - font)
    }
    return canvas
  }

  return (
    <>
      {drop}
      <div className={toolbar}>
        <input aria-label={t.watermarkText} value={text} onChange={(e) => setText(e.target.value)} className={`${inputClass} max-w-64`} />
        <NativeSelect aria-label={t.position} value={position} onChange={(e) => setPosition(e.target.value)}>
          <NativeSelectOption value="bottom">{t.bottomRight}</NativeSelectOption>
          <NativeSelectOption value="center">{t.center}</NativeSelectOption>
          <NativeSelectOption value="tile">{t.tiled}</NativeSelectOption>
        </NativeSelect>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t.opacity}<input type="range" min={10} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="accent-primary" /></label>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">{t.size}<input type="range" min={2} max={15} value={size} onChange={(e) => setSize(Number(e.target.value))} className="accent-primary" /></label>
      </div>
      {image && <Preview t={t} draw={draw} type={outputType(image.file)} name={`${baseName(image.file)}-watermark.${EXTENSION[outputType(image.file)]}`} deps={[image, text, position, opacity, size]} />}
    </>
  )
}

export function CombineImages({ t }: { t: T }) {
  const [images, setImages] = useState<{ name: string; bitmap: ImageBitmap }[]>([])
  const [direction, setDirection] = useState("vertical")
  const [gap, setGap] = useState(0)
  const [error, setError] = useState("")

  const add = async (files: File[]) => {
    setError("")
    const next: typeof images = []
    for (const file of files) {
      try { next.push({ name: file.name, bitmap: await createImageBitmap(file) }) } catch { setError(t.notImage) }
    }
    setImages((current) => [...current, ...next])
  }

  const draw = () => {
    const vertical = direction === "vertical"
    // Hepsi en küçük ortak kenara ölçeklenir
    const side = Math.min(...images.map((i) => (vertical ? i.bitmap.width : i.bitmap.height)))
    const sizes = images.map(({ bitmap }) => (vertical ? [side, (bitmap.height * side) / bitmap.width] : [(bitmap.width * side) / bitmap.height, side]))
    const total = sizes.reduce((sum, [w, h]) => sum + (vertical ? h : w), 0) + gap * (images.length - 1)
    const { canvas, context } = canvasOf(vertical ? side : total, vertical ? total : side)
    let at = 0
    images.forEach(({ bitmap }, i) => {
      const [w, h] = sizes[i]
      context.drawImage(bitmap, vertical ? 0 : at, vertical ? at : 0, w, h)
      at += (vertical ? h : w) + gap
    })
    return canvas
  }

  return (
    <>
      <FileDrop label={t.dropImages} accept="image/*" multiple onFiles={add} />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <ul className="flex flex-col gap-2">
        {images.map((item, i) => (
          <li key={i} className="flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <Button size="xs" variant="ghost" aria-label={t.remove} onClick={() => setImages(images.filter((_, x) => x !== i))}>×</Button>
          </li>
        ))}
      </ul>
      <div className={toolbar}>
        <NativeSelect aria-label={t.direction} value={direction} onChange={(e) => setDirection(e.target.value)}>
          <NativeSelectOption value="vertical">{t.vertical}</NativeSelectOption>
          <NativeSelectOption value="horizontal">{t.horizontal}</NativeSelectOption>
        </NativeSelect>
        <NumberField label={t.gap} value={gap} min={0} max={200} onChange={setGap} />
      </div>
      {images.length > 1 && <Preview t={t} draw={draw} type="image/png" name="combined.png" deps={[images, direction, gap]} />}
    </>
  )
}

export function ImageBase64({ t }: { t: T }) {
  const [output, setOutput] = useState("")
  const load = ([file]: File[]) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setOutput(String(reader.result))
    reader.readAsDataURL(file)
  }
  return (
    <>
      <FileDrop label={t.dropImage} accept="image/*" onFiles={load} />
      <div className={toolbar}>
        <Button disabled={!output} onClick={() => copyText(output, t)}>{t.copy}</Button>
        {output && <span className="text-xs text-muted-foreground">{formatBytes(output.length)}</span>}
      </div>
      <Textarea aria-label={t.output} readOnly value={output} className={`${outputArea} max-h-96 break-all`} />
    </>
  )
}

export function ColorPicker({ t }: { t: T }) {
  const { image, drop } = useImage(t)
  const [picked, setPicked] = useState<{ url: string; color: [number, number, number] } | null>(null)
  const color = picked && picked.url === image?.url ? picked.color : null

  const pick = (e: React.MouseEvent<HTMLImageElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * image!.bitmap.width)
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * image!.bitmap.height)
    const { context } = canvasOf(1, 1)
    context.drawImage(image!.bitmap, x, y, 1, 1, 0, 0, 1, 1)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    setPicked({ url: image!.url, color: [r, g, b] })
  }

  const text = color ? colorFormats(color) : ""

  return (
    <>
      {drop}
      {image && (
        <>
          <p className="text-xs text-muted-foreground">{t.pickHint}</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- yerel dosya önizlemesi */}
          <img src={image.url} alt={t.original} onClick={pick} className="mx-auto max-h-96 max-w-full cursor-crosshair" />
        </>
      )}
      {color && (
        <div className="flex items-center gap-4 rounded-xl bg-card p-3" data-testid="result">
          <span className="size-14 rounded-lg border" style={{ background: `rgb(${color.join(",")})` }} />
          <pre className="flex-1 font-mono text-sm">{text}</pre>
          <Button size="xs" onClick={() => copyText(text, t)}>{t.copy}</Button>
        </div>
      )}
    </>
  )
}

const ICON_SIZES = [16, 32, 48, 180, 192, 512]

export function Favicon({ t }: { t: T }) {
  const { image, drop } = useImage(t)

  const run = async () => {
    const { bitmap } = image!
    const side = Math.min(bitmap.width, bitmap.height)
    const icons = []
    for (const size of ICON_SIZES) {
      const { canvas, context } = canvasOf(size, size)
      context.imageSmoothingQuality = "high"
      // Kare olmayan görselin ortası alınır
      context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
      icons.push({ size, data: new Uint8Array(await (await toBlob(canvas, "image/png")).arrayBuffer()) })
    }
    const names: Record<number, string> = { 180: "apple-touch-icon.png", 192: "icon-192.png", 512: "icon-512.png" }
    const files = [{ name: "favicon.ico", data: ico(icons.slice(0, 3)) }, ...icons.map((i) => ({ name: names[i.size] ?? `favicon-${i.size}x${i.size}.png`, data: i.data }))]
    downloadBlob(new Blob([zip(files)], { type: "application/zip" }), "favicon.zip")
  }

  return (
    <>
      {drop}
      {/* eslint-disable-next-line @next/next/no-img-element -- yerel dosya önizlemesi */}
      {image && <img src={image.url} alt={t.original} className="mx-auto size-32 object-cover" />}
      <div className={toolbar}>
        <Button disabled={!image} onClick={run}>{t.createFavicon}</Button>
      </div>
    </>
  )
}

export function CompressToSize({ t, kb }: { t: T; kb: number }) {
  const [file, setFile] = useState<File | null>(null)
  const [target, setTarget] = useState(kb)
  const [result, setResult] = useState<{ blob: Blob; name: string } | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (!file) return
    setBusy(true)
    setResult(null)
    setError("")
    try {
      const bitmap = await createImageBitmap(file)
      const { width, height } = bitmap
      bitmap.close()
      const blob = await fitToSize(async (scale, quality) => {
        const output = await renderImage(file, "image/jpeg", quality, { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) })
        if (!output) throw new Error("canvas")
        return output.blob
      }, target * 1024)
      if (blob) setResult({ blob, name: `${baseName(file)}-${target}kb.jpg` })
      else setError(t.cannotFit)
    } catch {
      setError(t.notImage)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropImage} accept="image/*" onFiles={([next]) => { if (next && !busy) { setFile(next); setResult(null); setError("") } }} />
      {file && <p className="truncate rounded-lg bg-card px-3 py-2 text-sm">{file.name} · {formatBytes(file.size)}</p>}
      <div className={toolbar}>
        <NumberField label={t.targetKb} value={target} min={5} max={20000} onChange={(v) => { setTarget(v); setResult(null) }} />
        <Button disabled={!file || busy} onClick={run}>{t.compress}</Button>
        {result && <Button variant="outline" onClick={() => downloadBlob(result.blob, result.name)}>{t.download}</Button>}
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {result && <p role="status" className="text-xs text-success">{format(t.compressed, { size: formatBytes(result.blob.size) })}</p>}
    </>
  )
}
