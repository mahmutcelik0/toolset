"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { minifyJSON, formatJSON } from "@/lib/json"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": true,
    "roles": ["admin", "editor"]
  }
}`

// Highlight fonksiyonu - JSON renklendirme
function highlight(json: string): string {
  if (!json) return ""
  return json
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(
          /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:])/g,
          (m: string) => {
            if (/^"/.test(m)) return `<span style="color:#a8d8a8">${m}</span>`
            if (/true|false/.test(m)) return `<span style="color:#c9a0dc">${m}</span>`
            if (/null/.test(m)) return `<span style="color:#ff8c69">${m}</span>`
            if (/[{}[\]]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
            if (/[,:]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
            return `<span style="color:#ffb347">${m}</span>`
          }
      )
}

type Status = { type: "idle" | "ok" | "error"; msg: string; meta?: string }

export default function JsonMinifier({ t }: { t: Dictionary["components"]["json"] }) {
  const [input, setInput] = useState<string>(SAMPLE)
  const [output, setOutput] = useState<string>("")
  const [status, setStatus] = useState<Status>({ type: "idle", msg: t.pasteJson })
  
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const isFirstRender = useRef(true)

  // Minify işlemi
  const processMinify = useCallback((val: string) => {
    if (!val.trim()) {
      setOutput("")
      setStatus({ type: "idle", msg: t.pasteJson })
      return
    }

    const r = minifyJSON(val)
    if (r.ok) {
      setOutput(highlight(r.output))
      const saved = val.length - r.output.length
      setStatus({
        type: "ok",
        msg: format(t.minifiedStatus, { saved }),
        meta: format(t.chars, { count: r.output.length })
      })
    } else {
      setOutput("")
      setStatus({ type: "error", msg: r.error })
    }
  }, [t])

  // Input değişikliği - debounce ile
  const onInput = useCallback((val: string) => {
    setInput(val)
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => processMinify(val), 300)
  }, [processMinify])

  // İlk yükleme
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      processMinify(SAMPLE)
    }
  }, [processMinify])

  // Formatla (güzel görünüm için)
  const doFormat = () => {
    const r = formatJSON(input, 2)
    if (r.ok) {
      setInput(r.output)
      processMinify(r.output)
    } else {
      setStatus({ type: "error", msg: r.error })
    }
  }

  // Temizle
  const doClear = () => {
    setInput("")
    setOutput("")
    setStatus({ type: "idle", msg: t.pasteJson })
  }

  // Örnek yükle
  const doLoadSample = () => {
    setInput(SAMPLE)
    processMinify(SAMPLE)
  }

  // Toast
  const showToast = (msg: string) => toast.add({ title: msg })

  // Kopyala
  const copyOutput = () => {
    const text = document.getElementById("minify-output")?.innerText ?? ""
    if (!text) {
      showToast(t.nothingToCopy)
      return
    }
    navigator.clipboard.writeText(text).then(() => showToast(t.copied))
  }

  // İndir
  const downloadOutput = () => {
    const text = document.getElementById("minify-output")?.innerText ?? ""
    if (!text) {
      showToast(t.nothingToDownload)
      return
    }
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }))
    a.download = "minified.json"
    a.click()
    showToast(t.downloading)
  }

  // Yapıştır
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setInput(text)
      processMinify(text)
    } catch {
      showToast(t.clipboardError)
    }
  }

  // Status renkleri
  const dotColor = status.type === "ok" ? "bg-success" : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const msgColor = status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"

  // Minify istatistikleri
  const originalSize = input.length
  const minifiedSize = output ? output.replace(/<[^>]*>/g, "").length : 0
  const savedPercent = originalSize > 0 && minifiedSize > 0
      ? Math.round(((originalSize - minifiedSize) / originalSize) * 100)
      : 0

  return (
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap gap-2 items-center">
          <Button variant="default"
              onClick={() => processMinify(input)}
              
          >
            {t.minify}{" "}</Button>
          <Button variant="outline"
              onClick={doFormat}
              
          >
            {t.format}{" "}</Button>
          <div className="w-px h-5 bg-foreground/10" />
          <Button variant="outline"
              onClick={doClear}
              
          >
            {t.clear}{" "}</Button>
          <Button variant="outline"
              onClick={doLoadSample}
              
          >
            {t.sample}{" "}</Button>
        </div>

        {/* Status */}
        <div className="flex items-center gap-2 text-xs font-mono min-h-5">
          <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
          <span className={msgColor}>{status.msg}</span>
          {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
        </div>

        {/* Stats */}
        {originalSize > 0 && minifiedSize > 0 && (
            <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
              <span>{t.originalLabel}{" "}<span className="text-foreground">{originalSize}{" "}{t.charsUnit}</span></span>
              <span>{t.minifiedLabel}{" "}<span className="text-foreground">{minifiedSize}{" "}{t.charsUnit}</span></span>
              {savedPercent > 0 && (
                  <span className="text-success bg-success/10 px-2 py-0.5 rounded">
              {format(t.savedPercent, { percent: savedPercent })}</span>
              )}
            </div>
        )}

        {/* Editor panes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Input */}
          <Card className="gap-0 py-0 flex flex-col">
            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
              <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
              <Button variant="outline" size="xs"
                  onClick={handlePaste}
                  
              >
                {t.paste}{" "}</Button>
            </CardHeader>
            <Textarea
                value={input}
                onChange={(e) => onInput(e.target.value)}
                placeholder='{ "key": "value" }'
                spellCheck={false}
                className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
            />
          </Card>

          {/* Output */}
          <Card className="gap-0 py-0 flex flex-col">
            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
              <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.minifiedTitle}</span>
              <div className="flex gap-1">
                <Button variant="outline" size="xs" onClick={copyOutput} >{t.copy}</Button>
                <Button variant="outline" size="xs" onClick={downloadOutput} >{t.download}</Button>
              </div>
            </CardHeader>
            <div
                id="minify-output"
                className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
                dangerouslySetInnerHTML={{ __html: output }}
            />
          </Card>
        </div>

      </div>
  )
}