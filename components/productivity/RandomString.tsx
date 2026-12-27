"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { CHARSETS, randomString } from "@/lib/random"
import { Check, NumberField, Panel, copyText, outputArea, toolbar } from "@/components/common/shared"

export default function RandomString({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [length, setLength] = useState(24)
  const [count, setCount] = useState(5)
  const [sets, setSets] = useState({ lower: true, upper: true, digits: true, symbols: false })
  const [custom, setCustom] = useState("")
  const [output, setOutput] = useState("")

  const charset = custom || (Object.keys(sets) as (keyof typeof sets)[]).filter((k) => sets[k]).map((k) => CHARSETS[k]).join("")
  const generate = () => setOutput(Array.from({ length: count }, () => randomString(length, charset)).join("\n"))

  return (
    <>
      <div className={toolbar}>
        <Button disabled={!charset} onClick={generate}>{t.generate}</Button>
        <NumberField label={t.length} value={length} min={1} max={512} onChange={setLength} />
        <NumberField label={t.count} value={count} min={1} max={500} onChange={setCount} />
      </div>
      <div className={toolbar}>
        {(["lower", "upper", "digits", "symbols"] as const).map((key) => (
          <Check key={key} label={t[key]} checked={sets[key]} onChange={(on) => setSets({ ...sets, [key]: on })} />
        ))}
      </div>
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        {t.customChars}
        <input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="ABC123" spellCheck={false} className="h-9 rounded-lg border border-input bg-transparent px-2.5 font-mono text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
      </label>
      <Panel title={t.output} actions={<Button variant="outline" size="xs" onClick={() => copyText(output, t)}>{t.copy}</Button>}>
        <Textarea value={output} readOnly aria-label={t.output} placeholder={t.randomHint} spellCheck={false} className={outputArea} />
      </Panel>
    </>
  )
}
