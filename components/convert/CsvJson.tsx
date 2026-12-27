"use client"

import { useState } from "react"
import { Panel, copyText, outputArea, toolbar, Check, FileDrop } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { csvToJson, detectDelimiter, jsonToCsv, type Delimiter } from "@/lib/csv"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

const SAMPLE_CSV = `id,name,email,active,city\n1,John Smith,john@example.com,true,London\n2,"Doe, Jane",jane@example.com,false,"New York"`
const SAMPLE_JSON = `[\n  { "id": 1, "name": "John Smith", "address": { "city": "London" } },\n  { "id": 2, "name": "Jane Doe", "address": { "city": "Paris" }, "tags": ["admin"] }\n]`

export default function CsvJson({ mode, t }: { mode: "csv-to-json" | "json-to-csv"; t: Dictionary["components"]["convert"] }) {
  const toJson = mode === "csv-to-json"
  const sample = toJson ? SAMPLE_CSV : SAMPLE_JSON
  const [input, setInput] = useState(sample)
  const [output, setOutput] = useState("")
  const [delimiter, setDelimiter] = useState<Delimiter | "auto">(toJson ? "auto" : ",")
  const [typed, setTyped] = useState(true)
  const [status, setStatus] = useState<{ type: "idle" | "ok" | "error"; msg: string }>({ type: "idle", msg: t.hint })

  const reset = (value: string) => {
    setInput(value)
    setOutput("")
    setStatus({ type: "idle", msg: t.hint })
  }

  const convert = () => {
    setOutput("")
    if (!input.trim()) return setStatus({ type: "error", msg: t.empty })
    try {
      if (toJson) {
        const rows = csvToJson(input, delimiter === "auto" ? detectDelimiter(input) : delimiter, typed)
        setOutput(JSON.stringify(rows, null, 2))
        setStatus({ type: "ok", msg: format(t.converted, { count: rows.length }) })
      } else {
        const data = JSON.parse(input)
        setOutput(jsonToCsv(data, delimiter === "auto" ? "," : delimiter))
        setStatus({ type: "ok", msg: format(t.converted, { count: Array.isArray(data) ? data.length : 1 }) })
      }
    } catch (error) {
      const message = (error as Error).message
      setStatus({ type: "error", msg: message === "unclosed-quote" ? t.unclosedQuote : message === "not-objects" ? t.notObjects : format(t.invalidJson, { error: message }) })
    }
  }

  return (
    <>
      <div className={toolbar}>
        <Button onClick={convert}>{t.convert}</Button>
        <Button variant="outline" onClick={() => reset("")}>{t.clear}</Button>
        <Button variant="outline" onClick={() => reset(sample)}>{t.sample}</Button>
        <NativeSelect aria-label={t.delimiter} value={delimiter} onChange={(e) => { setDelimiter(e.target.value as Delimiter | "auto"); setOutput("") }}>
          {toJson && <NativeSelectOption value="auto">{t.delimiterAuto}</NativeSelectOption>}
          <NativeSelectOption value=",">{t.comma}</NativeSelectOption>
          <NativeSelectOption value=";">{t.semicolon}</NativeSelectOption>
          <NativeSelectOption value={"\t"}>{t.tab}</NativeSelectOption>
          <NativeSelectOption value="|">{t.pipe}</NativeSelectOption>
        </NativeSelect>
        {toJson && <Check label={t.detectTypes} checked={typed} onChange={(on) => { setTyped(on); setOutput("") }} />}
      </div>
      <FileDrop label={t.dropFile} accept={toJson ? ".csv,.tsv,.txt,text/csv" : ".json,application/json"} onFiles={([file]) => file?.text().then(reset)} />
      <p role="status" className={`text-xs ${status.type === "ok" ? "text-success" : status.type === "error" ? "text-destructive" : "text-muted-foreground"}`}>{status.msg}</p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Panel title={toJson ? "CSV" : "JSON"}>
          <Textarea value={input} onChange={(e) => { setInput(e.target.value); setOutput("") }} aria-label={toJson ? "CSV" : "JSON"} spellCheck={false} className={outputArea} />
        </Panel>
        <Panel
          title={toJson ? "JSON" : "CSV"}
          actions={
            <>
              <Button variant="outline" size="xs" onClick={() => copyText(output, t)}>{t.copy}</Button>
              <Button variant="outline" size="xs" disabled={!output} onClick={() => downloadText(output, toJson ? "data.json" : "data.csv", toJson ? "application/json" : "text/csv")}>{t.download}</Button>
            </>
          }
        >
          <Textarea value={output} readOnly aria-label={t.output} placeholder={t.outputPlaceholder} spellCheck={false} className={outputArea} />
        </Panel>
      </div>
    </>
  )
}
