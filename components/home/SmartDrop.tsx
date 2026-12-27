"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { FileDrop, formatBytes } from "@/components/common/shared"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { isTextFile, toolsForFiles, toolsForText } from "@/lib/detect"
import { setHandoff } from "@/lib/handoff"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

const MAX_TEXT = 2_000_000

export default function SmartDrop({ lang, t, names }: { lang: Locale; t: Dictionary["ui"]["smartDrop"]; names: Record<string, string> }) {
  const [files, setFiles] = useState<File[]>([])
  const [text, setText] = useState("")
  const root = useRef<HTMLDivElement>(null)

  const take = async (next: File[]) => {
    if (!next.length) return
    if (next.length === 1 && isTextFile(next[0]) && next[0].size <= MAX_TEXT) {
      setFiles([])
      setText(await next[0].text())
    } else {
      setText("")
      setFiles(next)
    }
    root.current?.scrollIntoView({ block: "nearest" })
  }

  // Sayfanın herhangi bir yerine bırakılan ya da yapıştırılan dosya da kabul edilir
  useEffect(() => {
    const over = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault() }
    const drop = (e: DragEvent) => {
      if (e.defaultPrevented || !e.dataTransfer?.files.length) return
      e.preventDefault()
      void take([...e.dataTransfer.files])
    }
    const paste = (e: ClipboardEvent) => {
      const pasted = [...(e.clipboardData?.files ?? [])]
      if (pasted.length) {
        e.preventDefault()
        void take(pasted)
      }
    }
    window.addEventListener("dragover", over)
    window.addEventListener("drop", drop)
    window.addEventListener("paste", paste)
    return () => {
      window.removeEventListener("dragover", over)
      window.removeEventListener("drop", drop)
      window.removeEventListener("paste", paste)
    }
  }, [])

  const slugs = files.length ? toolsForFiles(files) : toolsForText(text)
  const active = files.length > 0 || text.trim() !== ""

  return (
    <div ref={root} className="flex w-full max-w-xl flex-col gap-3 text-left">
      <FileDrop label={t.drop} accept="" multiple onFiles={take} />
      <Textarea aria-label={t.paste} placeholder={t.paste} value={text} rows={2} className="max-h-40 bg-card font-mono" onChange={(e) => { setFiles([]); setText(e.target.value) }} />
      {active && (
        <div role="status" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
          <p className="truncate text-xs text-muted-foreground">
            {files.length === 1 ? `${files[0].name} · ${formatBytes(files[0].size)}` : files.length ? format(t.files, { count: files.length }) : t.textDetected}
          </p>
          <div className="flex flex-wrap gap-2">
            {slugs.map((slug) => (
              <Link key={slug} href={localePath(lang, `/${slug}`)} className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => setHandoff(files.length ? { files } : { text })}>
                {names[slug]}
              </Link>
            ))}
            <Button variant="ghost" size="sm" onClick={() => { setFiles([]); setText("") }}>{t.clear}</Button>
          </div>
          {!slugs.length && <p className="text-sm">{t.unknown}</p>}
        </div>
      )}
      <p className="text-center text-xs text-muted-foreground">{t.privacy}</p>
    </div>
  )
}
