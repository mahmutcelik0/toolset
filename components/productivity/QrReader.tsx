"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { Panel, copyText, outputArea, useHandoffFiles } from "@/components/common/shared"

// jsQR bazı boyutlarda (özellikle çok büyük karelerde) kodu kaçırır; sırayla küçültülerek denenir.
// İlk boyut büyük fotoğrafları da sınırlar.
const SIZES = [1600, 1000, 600, 300]

async function decode(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file)
  const jsQR = (await import("jsqr")).default
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d", { willReadFrequently: true })!
  const longest = Math.max(bitmap.width, bitmap.height)
  try {
    for (const side of new Set(SIZES.map((size) => Math.min(size, longest)))) {
      canvas.width = Math.max(1, Math.round((bitmap.width * side) / longest))
      canvas.height = Math.max(1, Math.round((bitmap.height * side) / longest))
      // Saydam PNG'lerde kodun okunabilmesi için beyaz zemin
      context.fillStyle = "#fff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const image = context.getImageData(0, 0, canvas.width, canvas.height)
      const found = jsQR(image.data, image.width, image.height)
      if (found) return found.data
    }
    return null
  } finally {
    bitmap.close()
  }
}

export default function QrReader({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [text, setText] = useState("")
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: t.readerHint })

  const read = async (file: Blob | null | undefined) => {
    if (!file) return
    setText("")
    if (!file.type.startsWith("image/")) return setStatus({ type: "error", msg: t.notImage })
    try {
      const data = await decode(file)
      if (data === null) return setStatus({ type: "error", msg: t.qrNotFound })
      setText(data)
      setStatus({ type: "ok", msg: t.qrFound })
    } catch {
      setStatus({ type: "error", msg: t.notImage })
    }
  }

  // Panodan yapıştırma (Ctrl/⌘+V)
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = [...(event.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"))
      if (file) read(file)
    }
    document.addEventListener("paste", onPaste)
    return () => document.removeEventListener("paste", onPaste)
  })

  const isLink = /^https?:\/\/\S+$/i.test(text)

  useHandoffFiles("image/*", ([file]) => read(file))

  return (
    <>
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); read(e.dataTransfer.files[0]) }}
        className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border p-6 text-center text-sm text-muted-foreground hover:border-primary focus-within:border-primary"
      >
        {t.dropImage}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { read(e.target.files?.[0]); e.target.value = "" }} />
      </label>
      <p role="status" className={`text-xs ${status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"}`}>{status.msg}</p>
      <Panel title={t.result} actions={<Button variant="outline" size="xs" onClick={() => copyText(text, t)}>{t.copy}</Button>}>
        <Textarea value={text} readOnly aria-label={t.result} className={outputArea} />
      </Panel>
      {isLink && (
        <p className="text-xs break-all text-muted-foreground">
          {t.linkWarning} <a href={text} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline">{text}</a>
        </p>
      )}
    </>
  )
}
