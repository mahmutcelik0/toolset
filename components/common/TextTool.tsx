"use client"

import { useEffect, useState } from "react"
import { Panel, copyText, inputClass, outputArea, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { transform, type TransformKind } from "@/lib/transforms"

const SAMPLES: Record<TransformKind, string> = {
  slug: "Hello World! This is a Sample Title",
  binary: "Hello",
  nato: "Hello",
  roman: "2026",
  base: "255",
  color: "#3b82f6",
  url: "https://user@example.com:8080/path/page?lang=en&q=tool#top",
  chmod: "755",
  basicAuth: "admin:secret",
  encrypt: "Secret message",
  markdown: "# Title\n\nSome **bold** text and a [link](https://example.com).\n\n- one\n- two",
  totp: "JBSWY3DPEHPK3PXP",
}

export default function TextTool({ kind, t }: { kind: TransformKind; t: Dictionary["components"]["extra"] }) {
  const [input, setInput] = useState(SAMPLES[kind])
  const [decode, setDecode] = useState(false)
  const [password, setPassword] = useState("")
  const [now, setNow] = useState(0)
  const [result, setResult] = useState({ output: "", error: false })

  const totp = kind === "totp"
  // Kod 30 saniyede bir değişir
  useEffect(() => {
    if (!totp) return
    const tick = () => setNow(Date.now())
    const first = setTimeout(tick, 0)
    const timer = setInterval(tick, 1000)
    return () => { clearTimeout(first); clearInterval(timer) }
  }, [totp])

  const period = totp ? Math.floor(now / 30_000) : 0

  useEffect(() => {
    let current = true
    // Parola yazılırken her tuşta anahtar türetilmesin
    const timer = setTimeout(async () => {
      if (!input.trim() || (kind === "encrypt" && !password)) return setResult({ output: "", error: false })
      try {
        const output = await transform(kind, input, { decode, password })
        if (current) setResult({ output, error: false })
      } catch {
        if (current) setResult({ output: "", error: true })
      }
    }, kind === "encrypt" ? 300 : 0)
    return () => { current = false; clearTimeout(timer) }
  }, [kind, input, decode, password, period])

  const reversible = kind === "binary" || kind === "encrypt"

  return (
    <>
      <div className={toolbar}>
        {reversible && (
          <NativeSelect aria-label={t.mode} value={decode ? "decode" : "encode"} onChange={(e) => setDecode(e.target.value === "decode")}>
            <NativeSelectOption value="encode">{kind === "encrypt" ? t.encrypt : t.textToBinary}</NativeSelectOption>
            <NativeSelectOption value="decode">{kind === "encrypt" ? t.decrypt : t.binaryToText}</NativeSelectOption>
          </NativeSelect>
        )}
        {kind === "encrypt" && <input type="password" aria-label={t.password} placeholder={t.password} value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} max-w-64`} />}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Panel title={t.input} actions={<Button size="xs" variant="ghost" onClick={() => setInput("")}>{t.clear}</Button>}>
          <Textarea aria-label={t.input} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className={outputArea} />
        </Panel>
        <Panel
          title={t.output}
          actions={
            <>
              <Button size="xs" variant="ghost" onClick={() => copyText(result.output, t)}>{t.copy}</Button>
              <Button size="xs" variant="ghost" disabled={!result.output} onClick={() => downloadText(result.output, "output.txt")}>{t.download}</Button>
            </>
          }
        >
          <Textarea aria-label={t.output} readOnly value={result.output} className={outputArea} />
        </Panel>
      </div>
      {result.error && <p role="alert" className="text-xs text-destructive">{t.invalid}</p>}
      {totp && result.output && <p className="text-xs text-muted-foreground">{format(t.expires, { seconds: 30 - Math.floor((now % 30_000) / 1000) })}</p>}
    </>
  )
}
