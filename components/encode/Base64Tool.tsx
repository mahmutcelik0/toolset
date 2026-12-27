"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState } from "react"
import { encodeBase64, decodeBase64 } from "@/lib/base64"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

export default function Base64Tool({ t }: { t: Dictionary["components"]["encode"] }) {
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [mode, setMode] = useState<"encode" | "decode">("encode")
  const [status, setStatus] = useState<{ type: "ok" | "error" | "idle"; msg: string }>({ type: "idle", msg: t.enterText })

  const run = (val: string, m: "encode" | "decode") => {
    if (!val) { setOutput(""); setStatus({ type: "idle", msg: t.enterText }); return }
    const r = m === "encode" ? encodeBase64(val) : decodeBase64(val)
    if (r.ok) {
      setOutput(r.output)
      setStatus({ type: "ok", msg: m === "encode" ? t.encoded : t.decoded, })
    } else {
      setOutput("")
      setStatus({ type: "error", msg: t.invalidBase64 })
    }
  }

  const onInput = (val: string) => { setInput(val); run(val, mode) }
  const onModeChange = (m: "encode" | "decode") => { setMode(m); run(input, m) }

  const swap = () => {
    setInput(output)
    const newMode = mode === "encode" ? "decode" : "encode"
    setMode(newMode)
    run(output, newMode)
  }

  const dotColor = status.type === "ok" ? "bg-success" : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const msgColor = status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"

  return (
    <>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex bg-card border border-border rounded-lg p-1 gap-1">
          {(["encode", "decode"] as const).map((m) => (
            <Button variant={mode === m ? "default" : "ghost"} size="sm"
              key={m}
              onClick={() => onModeChange(m)}
              
            >
              {m === "encode" ? t.encode : t.decode}
            </Button>
          ))}
        </div>
        <Button variant="outline" onClick={swap} >
          {t.swapDirection}
        </Button>
        <Button variant="outline" onClick={() => { setInput(""); setOutput(""); setStatus({ type: "idle", msg: t.enterText }) }}
          >
          {t.clear}
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs font-mono min-h-5">
        <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span className={msgColor}>{status.msg}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="gap-0 py-0 flex flex-col">
          <div className="px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? t.plainText : "Base64"}
            </span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => onInput(e.target.value)}
            placeholder={mode === "encode" ? t.typeToEncode : t.pasteBase64}
            spellCheck={false}
            className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
          />
        </Card>

        <Card className="gap-0 py-0 flex flex-col">
          <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? t.base64Output : t.plainText}
            </span>
            <Button variant="outline" size="xs"
              onClick={() => navigator.clipboard.writeText(output)}
              
            >
              {t.copy}
            </Button>
          </CardHeader>
          <div className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all overflow-auto text-foreground/80">
            {output || <span className="text-muted-foreground/80">{t.outputPlaceholder}</span>}
          </div>
        </Card>
      </div>
    </>
  )
}