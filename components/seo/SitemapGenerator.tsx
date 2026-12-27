"use client"

import { useState } from "react"
import { Check, Panel, copyText, outputArea, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { downloadText } from "@/lib/download"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { sitemapXml } from "@/lib/seo"

const SAMPLE = "https://www.example.com/\nhttps://www.example.com/about\nhttps://www.example.com/products?page=1&sort=new"

export default function SitemapGenerator({ t }: { t: Dictionary["components"]["seo"] }) {
  const [input, setInput] = useState(SAMPLE)
  const [addDate, setAddDate] = useState(false)
  const [result, setResult] = useState({ xml: "", count: 0, invalid: [] as string[] })

  const edit = (value: string) => {
    setInput(value)
    setResult({ xml: "", count: 0, invalid: [] })
  }

  return (
    <>
      <div className={toolbar}>
        <Button onClick={() => setResult(sitemapXml(input, addDate ? new Date().toISOString().slice(0, 10) : ""))}>{t.generate}</Button>
        <Button variant="outline" onClick={() => edit("")}>{t.clear}</Button>
        <Button variant="outline" onClick={() => edit(SAMPLE)}>{t.sample}</Button>
        <Check label={t.addLastmod} checked={addDate} onChange={(on) => { setAddDate(on); edit(input) }} />
      </div>
      {result.xml && <p role="status" className="text-xs text-success">{format(t.urlCount, { count: result.count })}</p>}
      {result.invalid.length > 0 && (
        <p role="alert" className="text-xs break-all text-warning">{format(t.invalidUrls, { count: result.invalid.length, list: result.invalid.slice(0, 3).join(", ") })}</p>
      )}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Panel title={t.urls}>
          <Textarea value={input} onChange={(e) => edit(e.target.value)} aria-label={t.urls} placeholder={t.urlsPlaceholder} spellCheck={false} className={outputArea} />
        </Panel>
        <Panel
          title="sitemap.xml"
          actions={
            <>
              <Button variant="outline" size="xs" onClick={() => copyText(result.xml, t)}>{t.copy}</Button>
              <Button variant="outline" size="xs" disabled={!result.xml} onClick={() => downloadText(result.xml, "sitemap.xml", "application/xml")}>{t.download}</Button>
            </>
          }
        >
          <Textarea value={result.xml} readOnly aria-label="sitemap.xml" placeholder={t.sitemapHint} spellCheck={false} className={outputArea} />
        </Panel>
      </div>
    </>
  )
}
