"use client"

import { useEffect, useRef, useState } from "react"
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import { FileDrop, inputClass, toolbar } from "@/components/common/shared"
import SignaturePad from "@/components/pdf/SignaturePad"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { savePdf, type Item, type PageState } from "@/lib/pdfEdit"

interface Source {
  name: string
  bytes: ArrayBuffer
  pdf: PDFDocumentProxy
}

let nextId = 0

// Metin görsele çevrilir: her dil ve karakter ekranda göründüğü gibi PDF'e geçer
function textImage(text: string, size: number, color: string) {
  const scale = 4
  const lines = text.split("\n")
  const font = `${size * scale}px Helvetica, Arial, sans-serif`
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")!
  context.font = font
  canvas.width = Math.ceil(Math.max(...lines.map((l) => context.measureText(l).width))) + 2 * scale
  canvas.height = Math.ceil(lines.length * size * 1.3 * scale)
  // Boyut değişince bağlam ayarları sıfırlanır
  context.font = font
  context.fillStyle = color
  context.textBaseline = "middle"
  lines.forEach((line, i) => context.fillText(line, scale, (i + 0.5) * size * 1.3 * scale))
  return { src: canvas.toDataURL("image/png"), width: canvas.width / scale, height: canvas.height / scale }
}

async function fileImage(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return { src: canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9), width: canvas.width, height: canvas.height }
}

export default function PdfEditor({ t }: { t: Dictionary["components"]["pdfEditor"] }) {
  const [source, setSource] = useState<Source | null>(null)
  const [pages, setPages] = useState<PageState[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [text, setText] = useState("")
  const [fontSize, setFontSize] = useState(14)
  const [color, setColor] = useState("#111111")
  const [signing, setSigning] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)

  const page = pages[current]
  const active = items.find((i) => i.id === selected)

  useEffect(() => () => { source?.pdf.loadingTask.destroy() }, [source])

  useEffect(() => {
    if (!source || !page) return
    let task: RenderTask | undefined
    let stale = false
    ;(async () => {
      const pdfPage = await source.pdf.getPage(page.index + 1)
      if (stale) return
      const base = pdfPage.getViewport({ scale: 1, rotation: page.rotation })
      setSize({ width: base.width, height: base.height })
      const viewport = pdfPage.getViewport({ scale: Math.min(3, 1400 / base.width), rotation: page.rotation })
      const canvas = canvasRef.current!
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      task = pdfPage.render({ canvas, viewport, background: "#fff" })
      await task.promise
    })().catch((e) => { if ((e as Error).name !== "RenderingCancelledException") setError(t.renderFailed) })
    return () => { stale = true; task?.cancel() }
  }, [source, page, t.renderFailed])

  const open = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError("")
    try {
      const bytes = await file.arrayBuffer()
      const { PDFDocument } = await import("pdf-lib")
      await PDFDocument.load(bytes)
      const { loadPdfjs, pdfjsOptions } = await import("@/lib/pdfCompress")
      const pdf = await (await loadPdfjs()).getDocument(pdfjsOptions(bytes)).promise
      const states: PageState[] = []
      for (let i = 0; i < pdf.numPages; i++) states.push({ index: i, rotation: (await pdf.getPage(i + 1)).rotate })
      setSource({ name: file.name, bytes, pdf })
      setPages(states)
      setItems([])
      setCurrent(0)
      setSelected(null)
    } catch (e) {
      setError(format(/encrypt|password/i.test((e as Error).message) ? t.encrypted : t.invalidFile, { name: file.name }))
    }
    setBusy(false)
  }

  // Yeni öğe sayfanın ortasına, sayfaya sığacak boyutta eklenir
  const add = (image: { src: string; width: number; height: number }, maxWidth: number) => {
    const scale = Math.min(1, maxWidth / image.width, (size.height * 0.8) / image.height)
    const width = image.width * scale
    const height = image.height * scale
    const item = { id: nextId++, page: page.index, src: image.src, width, height, x: (size.width - width) / 2, y: (size.height - height) / 2 }
    setItems((list) => [...list, item])
    setSelected(item.id)
  }

  const update = (id: number, change: (item: Item) => Partial<Item>) =>
    setItems((list) => list.map((item) => (item.id === id ? { ...item, ...change(item) } : item)))

  const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))
  const move = (id: number, dx: number, dy: number) =>
    update(id, (item) => ({ x: clamp(item.x + dx, size.width - item.width), y: clamp(item.y + dy, size.height - item.height) }))

  const remove = (id: number) => {
    setItems((list) => list.filter((item) => item.id !== id))
    setSelected(null)
  }

  const rotate = () => {
    // Öğeler sayfayla birlikte yer değiştirir ama dik kalır
    setItems((list) => list.map((item) => {
      if (item.page !== page.index) return item
      const cx = item.x + item.width / 2
      const cy = item.y + item.height / 2
      return { ...item, x: clamp(size.height - cy - item.width / 2, size.height - item.width), y: clamp(cx - item.height / 2, size.width - item.height) }
    }))
    setPages((list) => list.map((p, i) => (i === current ? { ...p, rotation: (p.rotation + 90) % 360 } : p)))
    setSize({ width: size.height, height: size.width })
  }

  const deletePage = () => {
    setItems((list) => list.filter((item) => item.page !== page.index))
    setPages((list) => list.filter((_, i) => i !== current))
    setCurrent(Math.min(current, pages.length - 2))
    setSelected(null)
  }

  const save = async () => {
    setBusy(true)
    setError("")
    try {
      downloadBlob(await savePdf(source!.bytes, pages, items), source!.name.replace(/\.pdf$/i, "") + "-edited.pdf")
    } catch {
      setError(t.saveFailed)
    }
    setBusy(false)
  }

  if (!source || !page) {
    return (
      <>
        <FileDrop label={t.dropOne} accept="application/pdf,.pdf" onFiles={([file]) => open(file)} />
        <p className="text-xs text-muted-foreground">{t.privacy}</p>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      </>
    )
  }

  return (
    <>
      <div className={toolbar}>
        <Button onClick={save} disabled={busy}>{t.download}</Button>
        <Button variant="outline" onClick={() => { setSource(null); setError("") }}>{t.newFile}</Button>
        <Button variant="outline" size="xs" disabled={current === 0} onClick={() => { setCurrent(current - 1); setSelected(null) }}>←</Button>
        <span className="text-xs text-muted-foreground">{format(t.pageOf, { page: current + 1, count: pages.length })}</span>
        <Button variant="outline" size="xs" disabled={current === pages.length - 1} onClick={() => { setCurrent(current + 1); setSelected(null) }}>→</Button>
        <Button variant="outline" size="xs" onClick={rotate}>{t.rotate}</Button>
        <Button variant="outline" size="xs" disabled={pages.length === 1} onClick={deletePage}>{t.deletePage}</Button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl bg-card p-3">
        <div className={toolbar}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} aria-label={t.text} placeholder={t.textPlaceholder} className={`${inputClass} min-w-48 flex-1 py-1.5`} />
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {t.fontSize}
            <input type="number" min={6} max={96} value={fontSize} onChange={(e) => setFontSize(Math.min(96, Math.max(6, Number(e.target.value) || 6)))} className={`${inputClass} w-20`} />
          </label>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label={t.color} className="size-9 cursor-pointer rounded-lg border border-input bg-transparent" />
          <Button size="xs" disabled={!text.trim()} onClick={() => add(textImage(text, fontSize, color), size.width)}>{t.addText}</Button>
        </div>
        <div className={toolbar}>
          <Button variant="outline" size="xs" onClick={() => setSigning(!signing)} aria-expanded={signing}>{t.signature}</Button>
          <label className="cursor-pointer rounded-lg border border-border px-2 py-1 text-xs focus-within:border-ring">
            {t.addImage}
            <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) await fileImage(file).then((image) => add(image, size.width / 2), () => setError(t.notImage))
            }} />
          </label>
          {active && (
            <>
              <Button variant="outline" size="xs" aria-label={t.smaller} onClick={() => update(active.id, (i) => ({ width: i.width / 1.15, height: i.height / 1.15 }))}>−</Button>
              <Button variant="outline" size="xs" aria-label={t.bigger} onClick={() => update(active.id, (i) => {
                const scale = Math.min(1.15, size.width / i.width, size.height / i.height)
                return { width: i.width * scale, height: i.height * scale, x: clamp(i.x, size.width - i.width * scale), y: clamp(i.y, size.height - i.height * scale) }
              })}>+</Button>
              <Button variant="outline" size="xs" onClick={() => remove(active.id)}>{t.remove}</Button>
            </>
          )}
        </div>
        {signing && <SignaturePad color={color} t={t} onAdd={(signature) => { add(signature, size.width / 3); setSigning(false) }} />}
        <p className="text-xs text-muted-foreground">{t.hint}</p>
      </div>

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

      <div className="relative mx-auto w-full max-w-3xl self-center border border-border bg-white" onPointerDown={() => setSelected(null)}>
        <canvas ref={canvasRef} className="block w-full" />
        {items.filter((item) => item.page === page.index).map((item) => (
          // eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen data URL
          <img
            key={item.id}
            src={item.src}
            alt={t.addedItem}
            tabIndex={0}
            draggable={false}
            className={`absolute cursor-move touch-none select-none ${item.id === selected ? "outline-2 outline-primary outline-dashed" : ""}`}
            style={{ left: `${(item.x / size.width) * 100}%`, top: `${(item.y / size.height) * 100}%`, width: `${(item.width / size.width) * 100}%`, height: `${(item.height / size.height) * 100}%` }}
            onFocus={() => setSelected(item.id)}
            onPointerDown={(e) => {
              e.stopPropagation()
              e.currentTarget.setPointerCapture(e.pointerId)
              setSelected(item.id)
              drag.current = { id: item.id, x: e.clientX, y: e.clientY }
            }}
            onPointerMove={(e) => {
              if (drag.current?.id !== item.id) return
              const ratio = size.width / e.currentTarget.parentElement!.clientWidth
              move(item.id, (e.clientX - drag.current.x) * ratio, (e.clientY - drag.current.y) * ratio)
              drag.current = { id: item.id, x: e.clientX, y: e.clientY }
            }}
            onPointerUp={() => { drag.current = null }}
            onPointerCancel={() => { drag.current = null }}
            onKeyDown={(e) => {
              const step: Record<string, [number, number]> = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }
              if (step[e.key]) { e.preventDefault(); move(item.id, ...step[e.key]) }
              else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(item.id) }
            }}
          />
        ))}
      </div>
    </>
  )
}
