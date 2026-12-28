"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState } from "react"
import { minifyCSS, beautifyCSS } from "@/lib/css"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `/* Main stylesheet */
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 16px;
}

.button {
  display: inline-flex;
  align-items: center;
  background-color: #5b6af0;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
  transition: background 0.2s;
}

.button:hover {
  background-color: #7c8fff;
}`

export default function CSSTools({ t }: { t: Dictionary["components"]["other"] }) {
  const [input, setInput] = useState(SAMPLE)
  const [output, setOutput] = useState("")
  const [status, setStatus] = useState<{ type: "ok" | "error" | "idle"; msg: string; meta?: string }>({ type: "idle", msg: t.enterCss })

  const doMinify = () => {
    const r = minifyCSS(input)
    if (r.ok) {
      setOutput(r.output)
      setStatus({ type: "ok", msg: format(t.saved, { percent: r.saving }), meta: format(t.sizeChange, { from: r.originalSize, to: r.newSize }) })
    } else setStatus({ type: "error", msg: r.error })
  }

  const doBeautify = () => {
    const r = beautifyCSS(input)
    if (r.ok) {
      setOutput(r.output)
      setStatus({ type: "ok", msg: t.cssFormatted, meta: format(t.sizeBytes, { size: r.newSize }) })
    } else setStatus({ type: "error", msg: r.error })
  }

  const copy = () => {
    if (!output) return
    navigator.clipboard.writeText(output).then(() => setStatus(s => ({ ...s, msg: t.copied })))
  }

  const dotColor = status.type === "ok" ? "bg-success" : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const msgColor = status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"

  return (
    <>
      <div className="flex flex-wrap gap-2 items-center">
        <Button variant="default" onClick={doMinify} >
          {t.minifyCss}
        </Button>
        <Button variant="outline" onClick={doBeautify} >
          {t.beautifyCss}
        </Button>
        <div className="w-px h-5 bg-foreground/10" />
        <Button variant="outline" onClick={() => { setInput(""); setOutput("") }} >
          {t.clear}
        </Button>
        <Button variant="outline" onClick={() => setInput(SAMPLE)} >
          {t.loadSample}
        </Button>
      </div>

      <div className="flex items-center gap-2 text-xs font-mono min-h-5">
        <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span className={msgColor}>{status.msg}</span>
        {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="gap-0 py-0 flex flex-col">
          <div className="px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.pasteYourCssHere}
            spellCheck={false}
            className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
          />
        </Card>

        <Card className="gap-0 py-0 flex flex-col">
          <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.output2}</span>
            <Button variant="outline" size="xs" onClick={copy} >
              {t.copy}
            </Button>
          </CardHeader>
          <div className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed whitespace-pre overflow-auto text-foreground/80">
            {output || <span className="text-muted-foreground/80">{t.outputAppearsHere}</span>}
          </div>
        </Card>
      </div>
    </>
  )
}