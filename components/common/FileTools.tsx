"use client"

import { useState } from "react"
import md5 from "md5"
import { FileDrop, copyText, formatBytes, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { unzip, zip, type Entry } from "@/lib/zip"

type T = Dictionary["components"]["extra"]
const row = "flex items-center gap-3 rounded-lg bg-card px-3 py-2 text-sm"

export function FileHash({ t }: { t: T }) {
  const [result, setResult] = useState<{ name: string; hashes: [string, string][] } | null>(null)
  const [error, setError] = useState("")

  const run = async (file: File | undefined) => {
    if (!file) return
    setResult(null)
    setError("")
    try {
      const data = new Uint8Array(await file.arrayBuffer())
      const hashes: [string, string][] = [["MD5", md5(data)]]
      for (const name of ["SHA-1", "SHA-256", "SHA-512"]) {
        const digest = await crypto.subtle.digest(name, data)
        hashes.push([name, Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")])
      }
      setResult({ name: file.name, hashes })
    } catch {
      setError(t.tooLarge)
    }
  }

  return (
    <>
      <FileDrop label={t.dropAny} accept="" onFiles={([file]) => run(file)} />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {result && (
        <div className="flex flex-col gap-2" data-testid="result">
          <p className="text-sm">{result.name}</p>
          {result.hashes.map(([name, value]) => (
            <div key={name} className={row}>
              <span className="w-20 shrink-0 text-xs text-muted-foreground">{name}</span>
              <code className="min-w-0 flex-1 break-all">{value}</code>
              <Button size="xs" variant="ghost" onClick={() => copyText(value, t)}>{t.copy}</Button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export function ZipCreate({ t }: { t: T }) {
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  const run = async () => {
    setBusy(true)
    setError("")
    try {
      const entries = []
      for (const file of files) entries.push({ name: file.name, data: new Uint8Array(await file.arrayBuffer()) })
      downloadBlob(new Blob([zip(entries)], { type: "application/zip" }), "files.zip")
    } catch {
      setError(t.tooLarge)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <FileDrop label={t.dropFiles} accept="" multiple onFiles={(next) => { setFiles((current) => [...current, ...next]); setError("") }} />
      <ul className="flex flex-col gap-2">
        {files.map((file, i) => (
          <li key={i} className={row}>
            <span className="min-w-0 flex-1 truncate">{file.name} · {formatBytes(file.size)}</span>
            <Button size="xs" variant="ghost" aria-label={t.remove} onClick={() => setFiles(files.filter((_, x) => x !== i))}>×</Button>
          </li>
        ))}
      </ul>
      <div className={toolbar}>
        <Button disabled={!files.length || busy} onClick={run}>{t.createZip}</Button>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </>
  )
}

export function ZipExtract({ t }: { t: T }) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [error, setError] = useState("")

  const open = async (file: File | undefined) => {
    if (!file) return
    setEntries([])
    setError("")
    try {
      setEntries(unzip(new Uint8Array(await file.arrayBuffer())))
    } catch (e) {
      setError((e as Error).message === "encrypted" ? t.zipEncrypted : t.zipInvalid)
    }
  }

  const save = async (entry: Entry) => {
    try {
      downloadBlob(new Blob([await entry.read()]), entry.name.split("/").pop()!)
    } catch {
      setError(t.zipInvalid)
    }
  }

  return (
    <>
      <FileDrop label={t.dropZip} accept=".zip,application/zip" onFiles={([file]) => open(file)} />
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <ul className="flex flex-col gap-2" data-testid="result">
        {entries.map((entry) => (
          <li key={entry.name} className={row}>
            <span className="min-w-0 flex-1 truncate">{entry.name} · {formatBytes(entry.size)}</span>
            <Button size="xs" onClick={() => save(entry)}>{t.download}</Button>
          </li>
        ))}
      </ul>
    </>
  )
}
