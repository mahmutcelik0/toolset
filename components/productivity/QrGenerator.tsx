"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { Panel, outputArea, toolbar } from "@/components/common/shared"

type Level = "L" | "M" | "Q" | "H"

export default function QrGenerator({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [text, setText] = useState("https://example.com")
  const [level, setLevel] = useState<Level>("M")
  const [width, setWidth] = useState(512)
  const [result, setResult] = useState<{ png: string; svg: string } | null>(null)
  const [error, setError] = useState("")

  const generate = async () => {
    setResult(null)
    setError("")
    if (!text) return setError(t.enterText)
    try {
      const QRCode = (await import("qrcode")).default
      const options = { errorCorrectionLevel: level, width, margin: 2 }
      setResult({ png: await QRCode.toDataURL(text, options), svg: await QRCode.toString(text, { ...options, type: "svg" }) })
    } catch {
      setError(t.qrTooLong)
    }
  }

  const downloadPng = () => {
    const link = document.createElement("a")
    link.href = result!.png
    link.download = "qr-code.png"
    link.click()
  }

  return (
    <>
      <div className={toolbar}>
        <Button onClick={generate}>{t.generate}</Button>
        <NativeSelect aria-label={t.errorCorrection} value={level} onChange={(e) => { setLevel(e.target.value as Level); setResult(null) }}>
          {(["L", "M", "Q", "H"] as const).map((value) => (
            <NativeSelectOption key={value} value={value}>{t.errorCorrection}: {value}</NativeSelectOption>
          ))}
        </NativeSelect>
        <NativeSelect aria-label={t.size} value={String(width)} onChange={(e) => { setWidth(Number(e.target.value)); setResult(null) }}>
          {[256, 512, 1024].map((value) => (
            <NativeSelectOption key={value} value={String(value)}>{value} × {value} px</NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Panel title={t.content}>
          <Textarea value={text} onChange={(e) => { setText(e.target.value); setResult(null) }} aria-label={t.content} placeholder={t.qrPlaceholder} className={outputArea} />
        </Panel>
        <Panel
          title={t.qrCode}
          actions={
            <>
              <Button variant="outline" size="xs" disabled={!result} onClick={downloadPng}>PNG</Button>
              <Button variant="outline" size="xs" disabled={!result} onClick={() => downloadText(result!.svg, "qr-code.svg", "image/svg+xml")}>SVG</Button>
            </>
          }
        >
          <div className="flex min-h-72 items-center justify-center p-4">
            {result ? (
              // eslint-disable-next-line @next/next/no-img-element -- tarayıcıda üretilen data URL
              <img src={result.png} alt={t.qrCode} className="w-full max-w-72 rounded-md" />
            ) : (
              <span className="text-sm text-muted-foreground">{t.qrHint}</span>
            )}
          </div>
        </Panel>
      </div>
    </>
  )
}
