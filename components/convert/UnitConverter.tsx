"use client"

import { useState } from "react"
import { inputClass, toolbar } from "@/components/common/shared"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { UNITS, convertUnit, tidy, type Quantity } from "@/lib/units"

export default function UnitConverter({ t }: { t: Dictionary["components"]["more"] }) {
  const [quantity, setQuantity] = useState<Quantity>("length")
  const [value, setValue] = useState("1")
  const [from, setFrom] = useState("m")
  const [to, setTo] = useState("ft")
  const units = Object.keys(UNITS[quantity])
  const number = Number(value.replace(",", "."))
  const result = value.trim() && Number.isFinite(number) ? tidy(convertUnit(quantity, number, from, to)) : ""

  const change = (next: Quantity) => {
    const [first, second] = Object.keys(UNITS[next])
    setQuantity(next)
    setFrom(first)
    setTo(second)
  }
  const select = (label: string, current: string, set: (v: string) => void) => (
    <NativeSelect aria-label={label} value={current} onChange={(e) => set(e.target.value)}>
      {units.map((unit) => <NativeSelectOption key={unit} value={unit}>{(t.unitNames as Record<string, string>)[unit] ?? unit}</NativeSelectOption>)}
    </NativeSelect>
  )

  return (
    <>
      <div className={toolbar}>
        <NativeSelect aria-label={t.quantity} value={quantity} onChange={(e) => change(e.target.value as Quantity)}>
          {(Object.keys(UNITS) as Quantity[]).map((q) => <NativeSelectOption key={q} value={q}>{t[q]}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className={toolbar}>
        <input aria-label={t.value} inputMode="decimal" data-handoff value={value} onChange={(e) => setValue(e.target.value)} className={`${inputClass} max-w-48`} />
        {select(t.from, from, setFrom)}
        <span aria-hidden>→</span>
        {select(t.to, to, setTo)}
      </div>
      <p className="rounded-xl bg-card p-4 font-mono text-2xl break-all" data-testid="result">{result ? `${result} ${(t.unitNames as Record<string, string>)[to] ?? to}` : "—"}</p>
    </>
  )
}
