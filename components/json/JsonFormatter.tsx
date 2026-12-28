"use client"

import { useState, useCallback, useRef } from "react"
import { formatJSON, minifyJSON, sortKeysJSON } from "@/lib/json"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": true,
    "roles": ["admin", "editor"],
    "address": { "city": "London", "zip": "34000" }
  },
  "total": 42,
  "timestamp": null
}`

function highlight(json: string): string {
  return json
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(
      /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:])/g,
      (m) => {
        if (/^"/.test(m)) return /:$/.test(m) ? `<span style="color:#7cb9e8">${m}</span>` : `<span style="color:#a8d8a8">${m}</span>`
        if (/true|false/.test(m)) return `<span style="color:#c9a0dc">${m}</span>`
        if (/null/.test(m)) return `<span style="color:#ff8c69">${m}</span>`
        if (/[{}[\]]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
        if (/[,:]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
        return `<span style="color:#ffb347">${m}</span>`
      }
    )
}

type Status = { type: "idle" | "ok" | "error"; msg: string; meta?: string }

export default function JsonFormatter({ t }: { t: Dictionary["components"]["jsonFormatter"] }) {
  const [input, setInput] = useState(SAMPLE)
  const [output, setOutput] = useState(() => {
    const r = formatJSON(SAMPLE, 2)
    return r.ok ? highlight(r.output) : ""
  })
  const [indent, setIndent] = useState<string>("2")
  const [status, setStatus] = useState<Status>({ type: "ok", msg: t.valid, meta: t.sampleMeta })
  
const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const getIndent = () => (indent === "tab" ? "\t" : parseInt(indent))

  const applyResult = (raw: string, ind = getIndent()) => {
    const r = formatJSON(raw, ind)
    if (r.ok) {
      setOutput(highlight(r.output))
      setStatus({ type: "ok", msg: t.valid, meta: format(t.keys, { keys: r.keyCount, size: (r.byteSize / 1024).toFixed(1) }) })
    } else {
      setOutput("")
      setStatus({ type: "error", msg: r.error })
    }
  }

  const onInput = useCallback((val: string) => {
    setInput(val)
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => applyResult(val), 300)
  }, [indent])

  const doMinify = () => {
    const r = minifyJSON(input)
    if (r.ok) {
      setOutput(highlight(r.output))
      const saved = input.length - r.output.length
      setStatus({ type: "ok", msg: format(t.minified, { saved }), meta: format(t.chars, { count: r.output.length }) })
    } else setStatus({ type: "error", msg: r.error })
  }

  const doSort = () => {
    const r = sortKeysJSON(input, getIndent())
    if (r.ok) {
      setInput(r.output)
      setOutput(highlight(r.output))
      setStatus({ type: "ok", msg: t.sorted })
    } else setStatus({ type: "error", msg: r.error })
  }

  const showToast = (msg: string) => toast.add({ title: msg })

  const copyOutput = () => {
    const text = document.getElementById("json-output")?.innerText ?? ""
    if (!text) return
    navigator.clipboard.writeText(text).then(() => showToast(t.copied))
  }

  const downloadOutput = () => {
    const text = document.getElementById("json-output")?.innerText ?? ""
    if (!text) return
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }))
    a.download = "formatted.json"
    a.click()
    showToast(t.downloading)
  }

  const dotColor = status.type === "ok" ? "bg-success" : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const msgColor = status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-wrap gap-2 items-center">
        <Button variant="default" onClick={() => applyResult(input)} >
          {t.format}
        </Button>
        <Button variant="outline" onClick={doMinify} >
          {t.minify}
        </Button>
        <Button variant="outline" onClick={doSort} >
          {t.sortKeys}
        </Button>
        <div className="w-px h-5 bg-foreground/10" />
        <NativeSelect
          value={indent}
          onChange={(e) => { setIndent(e.target.value); applyResult(input, e.target.value === "tab" ? "\t" : parseInt(e.target.value)) }}
          
        >
          <NativeSelectOption value="2">{t.spaces2}</NativeSelectOption>
          <NativeSelectOption value="4">{t.spaces4}</NativeSelectOption>
          <NativeSelectOption value="tab">{t.tabOption}</NativeSelectOption>
        </NativeSelect>
        <div className="w-px h-5 bg-foreground/10" />
        <Button variant="outline" onClick={() => { setInput(""); setOutput(""); setStatus({ type: "idle", msg: t.empty }) }}
          >
          {t.clear}
        </Button>
        <Button variant="outline" onClick={() => { setInput(SAMPLE); applyResult(SAMPLE) }}
          >
          {t.sample}
        </Button>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 text-xs font-mono min-h-5">
        <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span className={msgColor}>{status.msg}</span>
        {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
      </div>

      {/* Editor panes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1">
        {/* Input */}
        <Card className="gap-0 py-0 flex flex-col">
          <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
            <Button variant="outline" size="xs" onClick={async () => { const t = await navigator.clipboard.readText(); setInput(t); applyResult(t) }}
              >
              {t.paste}
            </Button>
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
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.output}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="xs" onClick={copyOutput} >{t.copy}</Button>
              <Button variant="outline" size="xs" onClick={downloadOutput} >{t.download}</Button>
            </div>
          </CardHeader>
          <div
            id="json-output"
            className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
            dangerouslySetInnerHTML={{ __html: output }}
          />
        </Card>
      </div>

    </>
  )
}