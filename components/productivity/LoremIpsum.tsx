"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { loremIpsum, type LoremUnit } from "@/lib/lorem"
import { Check, NumberField, Panel, copyText, outputArea, toolbar } from "@/components/common/shared"

export default function LoremIpsum({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [unit, setUnit] = useState<LoremUnit>("paragraphs")
  const [count, setCount] = useState(3)
  const [startWithLorem, setStartWithLorem] = useState(true)
  const [output, setOutput] = useState("")

  return (
    <>
      <div className={toolbar}>
        <Button onClick={() => setOutput(loremIpsum(unit, count, startWithLorem))}>{t.generate}</Button>
        <NumberField label={t.count} value={count} min={1} max={500} onChange={setCount} />
        <NativeSelect aria-label={t.unit} value={unit} onChange={(e) => setUnit(e.target.value as LoremUnit)}>
          <NativeSelectOption value="paragraphs">{t.paragraphs}</NativeSelectOption>
          <NativeSelectOption value="sentences">{t.sentences}</NativeSelectOption>
          <NativeSelectOption value="words">{t.words}</NativeSelectOption>
        </NativeSelect>
        <Check label={t.startWithLorem} checked={startWithLorem} onChange={setStartWithLorem} />
      </div>
      <Panel title={t.output} actions={<Button variant="outline" size="xs" onClick={() => copyText(output, t)}>{t.copy}</Button>}>
        <Textarea value={output} readOnly aria-label={t.output} placeholder={t.loremHint} className={outputArea} />
      </Panel>
    </>
  )
}
