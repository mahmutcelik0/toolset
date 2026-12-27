"use client"

import { useState } from "react"
import type { SqlLanguage } from "sql-formatter"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { minifyHtml, minifySql } from "@/lib/code"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { SAMPLES } from "./samples"

export type CodeTool = keyof typeof SAMPLES

const FILES: Record<CodeTool, string> = {
  "sql-format": "query.sql",
  "sql-minify": "query.min.sql",
  "html-format": "page.html",
  "html-minify": "page.min.html",
  "css-format": "styles.css",
  "js-format": "script.js",
  "js-minify": "script.min.js",
}

const SQL_DIALECTS: [SqlLanguage, string][] = [
  ["sql", "Standard SQL"],
  ["postgresql", "PostgreSQL"],
  ["mysql", "MySQL"],
  ["mariadb", "MariaDB"],
  ["sqlite", "SQLite"],
  ["transactsql", "SQL Server"],
  ["plsql", "Oracle"],
  ["bigquery", "BigQuery"],
]

interface Options {
  indent: string
  dialect: SqlLanguage
  keywordCase: "upper" | "lower" | "preserve"
}

// Ağır kütüphaneler yalnızca ilk kullanımda indirilir
async function transform(tool: CodeTool, input: string, { indent, dialect, keywordCase }: Options): Promise<string> {
  const tab = indent === "tab"
  const beautifyOptions = { indent_size: tab ? 1 : Number(indent), indent_char: tab ? "\t" : " " }

  switch (tool) {
    case "sql-format": {
      const { format: formatSql } = await import("sql-formatter")
      return formatSql(input, { language: dialect, keywordCase, useTabs: tab, tabWidth: tab ? 4 : Number(indent) })
    }
    case "sql-minify":
      return minifySql(input)
    case "html-minify":
      return minifyHtml(input)
    case "html-format":
    case "css-format":
    case "js-format": {
      const { default: beautify } = await import("js-beautify")
      const run = tool === "html-format" ? beautify.html : tool === "css-format" ? beautify.css : beautify.js
      return run(input, beautifyOptions)
    }
    case "js-minify": {
      const { minify } = await import("terser")
      return (await minify(input, { module: /^\s*(import|export)\b/m.test(input) })).code ?? ""
    }
  }
}

const size = (text: string) => new TextEncoder().encode(text).length

export default function CodeTransform({ tool, t }: { tool: CodeTool; t: Dictionary["components"]["format"] }) {
  const minifying = tool.endsWith("minify")
  const [input, setInput] = useState<string>(SAMPLES[tool])
  const [output, setOutput] = useState("")
  const [busy, setBusy] = useState(false)
  const [options, setOptions] = useState<Options>({ indent: "2", dialect: "sql", keywordCase: "upper" })
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string; meta?: string }>({ type: "idle", msg: t.hint })

  const reset = (value: string) => {
    setInput(value)
    setOutput("")
    setStatus({ type: "idle", msg: t.hint })
  }

  const run = async (next: Options = options) => {
    if (!input.trim()) return setStatus({ type: "error", msg: t.empty })
    setBusy(true)
    try {
      const result = await transform(tool, input, next)
      setOutput(result)
      const before = size(input)
      const after = size(result)
      setStatus({
        type: "ok",
        msg: minifying ? format(t.minified, { percent: Math.max(0, Math.round((1 - after / before) * 100)) }) : t.formatted,
        meta: format(t.sizes, { from: before, to: after }),
      })
    } catch (error) {
      setOutput("")
      setStatus({ type: "error", msg: format(t.failed, { error: (error as Error).message.split("\n")[0] }) })
    } finally {
      setBusy(false)
    }
  }

  // Seçenek değişince mevcut çıktı yeniden üretilir
  const change = (patch: Partial<Options>) => {
    const next = { ...options, ...patch }
    setOptions(next)
    if (output) run(next)
  }

  const copy = () => {
    if (!output) return toast.add({ title: t.nothingToCopy })
    navigator.clipboard.writeText(output).then(() => toast.add({ title: t.copied }))
  }

  const dot = status.type === "ok" ? "bg-success" : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const text = status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"
  const area = "flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => run()} disabled={busy}>
          {minifying ? t.minify : t.format}
        </Button>
        <Button variant="outline" onClick={() => reset("")}>{t.clear}</Button>
        <Button variant="outline" onClick={() => reset(SAMPLES[tool])}>{t.sample}</Button>

        {tool === "sql-format" && (
          <>
            <NativeSelect aria-label={t.dialect} value={options.dialect} onChange={(e) => change({ dialect: e.target.value as SqlLanguage })}>
              {SQL_DIALECTS.map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect aria-label={t.keywordCase} value={options.keywordCase} onChange={(e) => change({ keywordCase: e.target.value as Options["keywordCase"] })}>
              <NativeSelectOption value="upper">{t.keywordsUpper}</NativeSelectOption>
              <NativeSelectOption value="lower">{t.keywordsLower}</NativeSelectOption>
              <NativeSelectOption value="preserve">{t.keywordsKeep}</NativeSelectOption>
            </NativeSelect>
          </>
        )}
        {!minifying && (
          <NativeSelect aria-label={t.indent} value={options.indent} onChange={(e) => change({ indent: e.target.value })}>
            <NativeSelectOption value="2">{t.spaces2}</NativeSelectOption>
            <NativeSelectOption value="4">{t.spaces4}</NativeSelectOption>
            <NativeSelectOption value="tab">{t.tabs}</NativeSelectOption>
          </NativeSelect>
        )}
      </div>

      <div className="flex min-h-5 items-center gap-2 font-mono text-xs">
        <div className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className={text}>{status.msg}</span>
        {status.meta && <span className="ml-auto text-muted-foreground/80">{status.meta}</span>}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card className="flex flex-col gap-0 py-0">
          <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
          </CardHeader>
          <Textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.placeholder} aria-label={t.input} spellCheck={false} className={area} />
        </Card>

        <Card className="flex flex-col gap-0 py-0">
          <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.output}</span>
            <div className="flex gap-1">
              <Button variant="outline" size="xs" onClick={copy}>{t.copy}</Button>
              <Button variant="outline" size="xs" disabled={!output} onClick={() => downloadText(output, FILES[tool])}>{t.download}</Button>
            </div>
          </CardHeader>
          <Textarea value={output} readOnly placeholder={t.outputPlaceholder} aria-label={t.output} spellCheck={false} className={area} />
        </Card>
      </div>
    </>
  )
}
