"use client"

import { useState } from "react"
import { Check, Panel, copyText, inputClass, outputArea } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { metaTags, type MetaInput } from "@/lib/seo"

const SAMPLE: MetaInput = {
  title: "Example Store - Handmade Goods",
  description: "Discover handmade goods crafted by independent makers, with free shipping on all orders.",
  url: "https://www.example.com/",
  image: "https://www.example.com/cover.png",
  siteName: "Example Store",
  noindex: false,
}

export default function MetaTagGenerator({ t }: { t: Dictionary["components"]["seo"] }) {
  const [input, setInput] = useState<MetaInput>(SAMPLE)
  const output = metaTags(input)

  const field = (key: "title" | "description" | "url" | "image" | "siteName", label: string, limit?: number) => (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span className="flex justify-between gap-2">
        {label}
        {limit && <span className={input[key].length > limit ? "text-warning" : ""}>{format(t.length, { count: input[key].length, limit })}</span>}
      </span>
      <input value={input[key]} onChange={(e) => setInput({ ...input, [key]: e.target.value })} className={inputClass} />
    </label>
  )

  return (
    <>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setInput({ title: "", description: "", url: "", image: "", siteName: "", noindex: false })}>{t.clear}</Button>
        <Button variant="outline" onClick={() => setInput(SAMPLE)}>{t.sample}</Button>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {field("title", t.pageTitle, 60)}
        {field("siteName", t.siteName)}
        <div className="md:col-span-2">{field("description", t.description, 160)}</div>
        {field("url", t.pageUrl)}
        {field("image", t.imageUrl)}
      </div>
      <Check label={t.noindex} checked={input.noindex} onChange={(noindex) => setInput({ ...input, noindex })} />
      <Panel title={t.output} actions={<Button variant="outline" size="xs" onClick={() => copyText(output, t)}>{t.copy}</Button>}>
        <Textarea value={output} readOnly aria-label={t.output} spellCheck={false} className={outputArea} />
      </Panel>
    </>
  )
}
