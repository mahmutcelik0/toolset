"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { downloadBlob, downloadText } from "@/lib/download"
import { qrPdf } from "@/lib/qrPdf"
import { QR_TYPES, emptyQrFields, qrPayload, type QrFields, type QrType } from "@/lib/qr"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { Check, Panel, inputClass, outputArea, toolbar } from "@/components/common/shared"

type Level = "L" | "M" | "Q" | "H"

export default function QrGenerator({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [type, setType] = useState<QrType>("url")
  const [fields, setFields] = useState<QrFields>({ ...emptyQrFields, url: "https://example.com" })
  const [level, setLevel] = useState<Level>("M")
  const [width, setWidth] = useState(512)
  const [result, setResult] = useState<{ png: string; svg: string; text: string } | null>(null)
  const [error, setError] = useState("")

  const set = (key: keyof QrFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }))
    setResult(null)
    setError("")
  }

  const field = (key: keyof QrFields, label: string, inputType = "text") => (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      {label}
      <input type={inputType} value={fields[key]} onChange={(e) => set(key, e.target.value)} className={inputClass} />
    </label>
  )

  const area = (key: "url" | "text", label: string) => (
    <Textarea value={fields[key]} onChange={(e) => set(key, e.target.value)} aria-label={label} placeholder={t.qrPlaceholder} className={outputArea} />
  )

  const generate = async () => {
    setResult(null)
    setError("")
    const text = qrPayload(type, fields)
    if (!text) return setError(t.qrMissing)
    try {
      const QRCode = (await import("qrcode")).default
      const options = { errorCorrectionLevel: level, width, margin: 2 }
      setResult({ text, png: await QRCode.toDataURL(text, options), svg: await QRCode.toString(text, { ...options, type: "svg" }) })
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

  const downloadPdf = async () => {
    try {
      downloadBlob(await qrPdf(result!.text, level), "qr-code.pdf")
    } catch {
      setError(t.qrPdfFailed)
    }
  }

  return (
    <>
      <div className={toolbar}>
        <Button onClick={generate}>{t.generate}</Button>
        <NativeSelect aria-label={t.qrType} value={type} onChange={(e) => { setType(e.target.value as QrType); setResult(null); setError("") }}>
          {QR_TYPES.map((value) => (
            <NativeSelectOption key={value} value={value}>{t.qrTypes[value]}</NativeSelectOption>
          ))}
        </NativeSelect>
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
          {type === "url" || type === "text" ? (
            area(type, t.qrTypes[type])
          ) : (
            <div className="flex min-h-72 flex-col gap-3 p-4">
              {type === "wifi" && (
                <>
                  {field("ssid", t.wifiName)}
                  <NativeSelect aria-label={t.wifiSecurity} value={fields.security} onChange={(e) => set("security", e.target.value)}>
                    <NativeSelectOption value="WPA">WPA / WPA2 / WPA3</NativeSelectOption>
                    <NativeSelectOption value="WEP">WEP</NativeSelectOption>
                    <NativeSelectOption value="nopass">{t.wifiOpen}</NativeSelectOption>
                  </NativeSelect>
                  {fields.security !== "nopass" && field("password", t.wifiPassword)}
                  <Check label={t.wifiHidden} checked={!!fields.hidden} onChange={(on) => set("hidden", on ? "1" : "")} />
                </>
              )}
              {type === "email" && <>{field("email", t.emailAddress, "email")}{field("subject", t.emailSubject)}{field("message", t.message)}</>}
              {type === "phone" && field("phone", t.phoneNumber, "tel")}
              {type === "sms" && <>{field("phone", t.phoneNumber, "tel")}{field("message", t.message)}</>}
              {type === "vcard" && <>{field("name", t.fullName)}{field("company", t.company)}{field("phone", t.phoneNumber, "tel")}{field("email", t.emailAddress, "email")}{field("website", t.website, "url")}</>}
            </div>
          )}
        </Panel>
        <Panel
          title={t.qrCode}
          actions={
            <>
              <Button variant="outline" size="xs" disabled={!result} onClick={downloadPng}>PNG</Button>
              <Button variant="outline" size="xs" disabled={!result} onClick={() => downloadText(result!.svg, "qr-code.svg", "image/svg+xml")}>SVG</Button>
              <Button variant="outline" size="xs" disabled={!result} onClick={downloadPdf}>PDF</Button>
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
