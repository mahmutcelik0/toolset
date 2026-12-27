"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { downloadText } from "@/lib/download"
import { FAKE_FIELDS, fakeRecords, toCsv, type FakeField, type FakeRecord } from "@/lib/fake"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { Check, NumberField, Panel, copyText, outputArea, toolbar } from "@/components/common/shared"

export default function FakeData({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [count, setCount] = useState(5)
  const [fields, setFields] = useState<FakeField[]>(["id", "firstName", "lastName", "email", "phone", "city"])
  const [kind, setKind] = useState<"json" | "csv">("json")
  const [records, setRecords] = useState<FakeRecord[]>([])

  const output = !records.length ? "" : kind === "json" ? JSON.stringify(records, null, 2) : toCsv(records, fields)

  const toggle = (field: FakeField, on: boolean) => {
    // Sıra her zaman FAKE_FIELDS sırasıdır
    setFields(FAKE_FIELDS.filter((f) => (f === field ? on : fields.includes(f))))
    setRecords([])
  }

  return (
    <>
      <div className={toolbar}>
        <Button disabled={!fields.length} onClick={() => setRecords(fakeRecords(count, fields))}>{t.generate}</Button>
        <NumberField label={t.records} value={count} min={1} max={1000} onChange={setCount} />
        <NativeSelect aria-label={t.outputFormat} value={kind} onChange={(e) => setKind(e.target.value as "json" | "csv")}>
          <NativeSelectOption value="json">JSON</NativeSelectOption>
          <NativeSelectOption value="csv">CSV</NativeSelectOption>
        </NativeSelect>
      </div>
      <fieldset className={toolbar}>
        <legend className="mb-2 text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.fields}</legend>
        {FAKE_FIELDS.map((field) => (
          <Check key={field} label={field} checked={fields.includes(field)} onChange={(on) => toggle(field, on)} />
        ))}
      </fieldset>
      <p className="text-xs text-muted-foreground">{t.fakeNote}</p>
      <Panel
        title={t.output}
        actions={
          <>
            <Button variant="outline" size="xs" onClick={() => copyText(output, t)}>{t.copy}</Button>
            <Button variant="outline" size="xs" disabled={!output} onClick={() => downloadText(output, `fake-data.${kind}`)}>{t.download}</Button>
          </>
        }
      >
        <Textarea value={output} readOnly aria-label={t.output} placeholder={t.fakeHint} spellCheck={false} className={outputArea} />
      </Panel>
    </>
  )
}
