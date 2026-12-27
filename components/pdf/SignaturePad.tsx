"use client"

import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"

/** Çizilen kısmı kırpıp saydam PNG verir */
function trimmed(canvas: HTMLCanvasElement) {
  const { width, height } = canvas
  const data = canvas.getContext("2d")!.getImageData(0, 0, width, height).data
  let left = width, top = height, right = 0, bottom = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < left) return null
  const out = document.createElement("canvas")
  out.width = right - left + 1
  out.height = bottom - top + 1
  out.getContext("2d")!.drawImage(canvas, left, top, out.width, out.height, 0, 0, out.width, out.height)
  return { src: out.toDataURL("image/png"), width: out.width, height: out.height }
}

export default function SignaturePad({ color, t, onAdd }: {
  color: string
  t: { signatureHint: string; addSignature: string; clear: string }
  onAdd: (signature: { src: string; width: number; height: number }) => void
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const [drawn, setDrawn] = useState(false)

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width, y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height }
  }

  const line = (to: { x: number; y: number }) => {
    const context = ref.current!.getContext("2d")!
    context.strokeStyle = color
    context.lineWidth = 4
    context.lineCap = "round"
    context.beginPath()
    context.moveTo(last.current!.x, last.current!.y)
    context.lineTo(to.x, to.y)
    context.stroke()
    last.current = to
    setDrawn(true)
  }

  const clear = () => {
    const canvas = ref.current!
    canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height)
    setDrawn(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <canvas
        ref={ref}
        width={600}
        height={200}
        aria-label={t.signatureHint}
        className="w-full max-w-md touch-none rounded-lg border border-border bg-white"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = point(e); line(point(e)) }}
        onPointerMove={(e) => { if (last.current) line(point(e)) }}
        onPointerUp={() => { last.current = null }}
        onPointerCancel={() => { last.current = null }}
      />
      <p className="text-xs text-muted-foreground">{t.signatureHint}</p>
      <div className="flex gap-2">
        <Button size="xs" disabled={!drawn} onClick={() => { const result = trimmed(ref.current!); if (result) { onAdd(result); clear() } }}>{t.addSignature}</Button>
        <Button size="xs" variant="outline" onClick={clear}>{t.clear}</Button>
      </div>
    </div>
  )
}
