"use client"

import { useState } from "react"
import { NumberField, Panel, copyText, outputArea, toolbar } from "@/components/common/shared"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { downloadText } from "@/lib/download"
import { generate, type GeneratorKind } from "@/lib/generate"
import type { Dictionary } from "@/lib/i18n/dictionary"

export default function GeneratorTool({ kind, t }: { kind: GeneratorKind; t: Dictionary["components"]["extra"] }) {
  const [count, setCount] = useState(5)
  const [bits, setBits] = useState(2048)
  const [output, setOutput] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    setOutput(await generate(kind, count, bits))
    setBusy(false)
  }

  return (
    <>
      <div className={toolbar}>
        {kind === "rsa" ? (
          <NativeSelect aria-label={t.keySize} value={bits} onChange={(e) => setBits(Number(e.target.value))}>
            <NativeSelectOption value={2048}>2048 bit</NativeSelectOption>
            <NativeSelectOption value={4096}>4096 bit</NativeSelectOption>
          </NativeSelect>
        ) : (
          <NumberField label={t.count} value={count} min={1} max={1000} onChange={setCount} />
        )}
        <Button disabled={busy} onClick={run}>{t.generate}</Button>
      </div>
      <Panel
        title={t.output}
        actions={
          <>
            <Button size="xs" variant="ghost" onClick={() => copyText(output, t)}>{t.copy}</Button>
            <Button size="xs" variant="ghost" disabled={!output} onClick={() => downloadText(output, `${kind}.txt`)}>{t.download}</Button>
          </>
        }
      >
        <Textarea aria-label={t.output} readOnly value={output} className={outputArea} />
      </Panel>
    </>
  )
}
