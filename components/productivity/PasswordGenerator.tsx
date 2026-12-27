"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { generatePassword, type CHARSETS } from "@/lib/random"
import { Check, NumberField, Panel, copyText, toolbar } from "@/components/common/shared"

type SetName = keyof typeof CHARSETS
const SET_NAMES: SetName[] = ["lower", "upper", "digits", "symbols"]

export default function PasswordGenerator({ t }: { t: Dictionary["components"]["productivity"] }) {
  const [length, setLength] = useState(20)
  const [sets, setSets] = useState<SetName[]>(SET_NAMES)
  const [excludeSimilar, setExcludeSimilar] = useState(false)
  const [result, setResult] = useState({ password: "", bits: 0 })

  const generate = () => setResult(generatePassword(length, sets, excludeSimilar))

  const strength = result.bits >= 100 ? t.strengthVeryStrong : result.bits >= 75 ? t.strengthStrong : result.bits >= 50 ? t.strengthFair : t.strengthWeak
  const color = result.bits >= 75 ? "bg-success" : result.bits >= 50 ? "bg-warning" : "bg-destructive"

  return (
    <>
      <div className={toolbar}>
        <Button disabled={!sets.length} onClick={generate}>{t.generate}</Button>
        <NumberField label={t.length} value={length} min={4} max={128} onChange={setLength} />
      </div>
      <div className={toolbar}>
        {SET_NAMES.map((name) => (
          <Check key={name} label={t[name]} checked={sets.includes(name)} onChange={(on) => setSets(SET_NAMES.filter((n) => (n === name ? on : sets.includes(n))))} />
        ))}
        <Check label={t.excludeSimilar} checked={excludeSimilar} onChange={setExcludeSimilar} />
      </div>
      <Panel title={t.password} actions={<Button variant="outline" size="xs" onClick={() => copyText(result.password, t)}>{t.copy}</Button>}>
        <output data-testid="password" className="min-h-16 p-4 font-mono text-lg break-all">
          {result.password || <span className="text-sm text-muted-foreground">{t.passwordHint}</span>}
        </output>
      </Panel>
      {result.password && (
        <div className="flex flex-col gap-2 text-xs text-muted-foreground">
          <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
            <div className={`h-full ${color}`} style={{ width: `${Math.min(100, (result.bits / 128) * 100)}%` }} />
          </div>
          <span>{format(t.strength, { level: strength, bits: result.bits })}</span>
        </div>
      )}
      <p className="text-xs text-muted-foreground">{t.privacyNote}</p>
    </>
  )
}
