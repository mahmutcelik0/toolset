"use client"

import { useState } from "react"
import { FileDrop, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { detectDelimiter, parseCsv } from "@/lib/csv"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"

type T = Dictionary["components"]["more"]

const escape = (value: unknown, delimiter: string) => {
  const text = value === null || value === undefined ? "" : value instanceof Date ? value.toISOString().replace("T00:00:00.000Z", "") : String(value)
  return text.includes(delimiter) || /["\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function ExcelToCsv({ t }: { t: T }) {
  const [book, setBook] = useState<{ name: string; sheets: { sheet: string; data: unknown[][] }[] } | null>(null)
  const [index, setIndex] = useState(0)
  const [delimiter, setDelimiter] = useState(",")
  const [error, setError] = useState("")

  const open = async (file: File | undefined) => {
    if (!file) return
    setBook(null)
    setError("")
    try {
      const { default: read } = await import("read-excel-file/browser")
      setBook({ name: file.name.replace(/\.xlsx$/i, ""), sheets: await read(file) })
      setIndex(0)
    } catch {
      setError(t.badExcel)
    }
  }

  const csv = book?.sheets[index]?.data.map((row) => row.map((cell) => escape(cell, delimiter)).join(delimiter)).join("\n") ?? ""

  return (
    <>
      <FileDrop label={t.dropExcel} accept=".xlsx" onFiles={([file]) => open(file)} />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {book && (
        <>
          <div className={toolbar}>
            <NativeSelect aria-label={t.sheet} value={index} onChange={(e) => setIndex(Number(e.target.value))}>
              {book.sheets.map((s, i) => <NativeSelectOption key={s.sheet} value={i}>{s.sheet}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect aria-label={t.delimiter} value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
              <NativeSelectOption value=",">,</NativeSelectOption>
              <NativeSelectOption value=";">;</NativeSelectOption>
            </NativeSelect>
            {/* BOM: Excel Türkçe harfleri doğru açsın */}
            <Button onClick={() => downloadBlob(new Blob(["\uFEFF" + csv], { type: "text/csv" }), `${book.name}.csv`)}>{t.download}</Button>
          </div>
          <textarea readOnly aria-label={t.output} value={csv} className="min-h-72 rounded-xl border bg-card p-4 font-mono text-sm" />
        </>
      )}
    </>
  )
}

export function CsvToExcel({ t }: { t: T }) {
  const [text, setText] = useState("name,city,score\nAyşe,İzmir,92\nJohn,London,85")
  const [name, setName] = useState("data")
  const [error, setError] = useState("")

  const run = async () => {
    setError("")
    try {
      const rows = parseCsv(text, detectDelimiter(text))
      if (!rows.length) return setError(t.badCsv)
      const data = rows.map((row) =>
        row.map((value) => {
          // Baştaki sıfırlar ve çok uzun sayılar metin kalır
          const number = /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value) && String(Number(value)) === value
          return number ? { value: Number(value), type: Number } : { value, type: String }
        })
      )
      const { default: write } = await import("write-excel-file/browser")
      downloadBlob(await write(data).toBlob(), `${name}.xlsx`)
    } catch {
      setError(t.badCsv)
    }
  }

  return (
    <>
      <FileDrop label={t.dropCsv} accept=".csv,.tsv,.txt,text/csv" onFiles={([file]) => { if (file) void file.text().then((value) => { setText(value); setName(file.name.replace(/\.[^.]+$/, "")) }) }} />
      <textarea aria-label={t.csvInput} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} className="min-h-72 rounded-xl border bg-card p-4 font-mono text-sm" />
      <div className={toolbar}>
        <Button disabled={!text.trim()} onClick={run}>{t.createExcel}</Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </>
  )
}
