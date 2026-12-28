"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef } from "react"
import { testRegex, buildHighlightedHTML } from "@/lib/regex"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_PATTERN = "(\\w+)@(\\w+\\.\\w+)"
const SAMPLE_INPUT = `Write to john@example.com or jane@company.org for details.
Invalid: @nodomain, missing@, test@.com`

const FLAG_OPTIONS = [
  { flag: "g", label: "g", desc: "flagGlobal" },
  { flag: "i", label: "i", desc: "flagIgnoreCase" },
  { flag: "m", label: "m", desc: "flagMultiline" },
  { flag: "s", label: "s", desc: "flagDotAll" },
] as const

export default function RegexTester({ t }: { t: Dictionary["components"]["regex"] }) {
  const [pattern, setPattern] = useState(SAMPLE_PATTERN)
  const [flags, setFlags] = useState("g")
  const [input, setInput] = useState(SAMPLE_INPUT)
  const [highlighted, setHighlighted] = useState("")
  const [matches, setMatches] = useState<import("@/lib/regex").RegexMatch[]>([])
  const [status, setStatus] = useState<{ type: "ok" | "error" | "idle"; msg: string }>({ type: "idle", msg: "" })
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const run = useCallback((p: string, f: string, inp: string) => {
    if (!p) { setHighlighted(""); setMatches([]); setStatus({ type: "idle", msg: t.enterPattern }); return }
    const r = testRegex(p, f, inp)
    if (r.ok) {
      setMatches(r.matches)
      setHighlighted(buildHighlightedHTML(inp, r.matches))
      setStatus({ type: "ok", msg: r.count === 0 ? t.noMatches : format(t.matchesFound, { count: r.count }) })
    } else {
      setMatches([])
      setHighlighted("")
      setStatus({ type: "error", msg: r.error })
    }
  }, [t])

  const onPatternChange = (val: string) => {
    setPattern(val)
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => run(val, flags, input), 200)
  }

  const onFlagToggle = (flag: string) => {
    const newFlags = flags.includes(flag) ? flags.replace(flag, "") : flags + flag
    setFlags(newFlags)
    run(pattern, newFlags, input)
  }

  const onInputChange = (val: string) => {
    setInput(val)
    clearTimeout(debounce.current)
    debounce.current = setTimeout(() => run(pattern, flags, val), 200)
  }

  const dotColor = status.type === "ok" ? (matches.length > 0 ? "bg-success" : "bg-warning") : status.type === "error" ? "bg-destructive" : "bg-foreground/20"
  const msgColor = status.type === "ok" ? (matches.length > 0 ? "text-success" : "text-warning") : status.type === "error" ? "text-destructive" : "text-muted-foreground"

  return (
    <>
      {/* Pattern input */}
      <div className="flex flex-col gap-2">
        <Card className="gap-0 py-0 flex items-center">
          <span className="px-4 text-muted-foreground/80 font-mono text-sm select-none">/</span>
          <Input
            value={pattern}
            onChange={(e) => onPatternChange(e.target.value)}
            placeholder={t.patternPlaceholder}
            spellCheck={false}
            className="flex-1 h-11 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
          />
          <span className="px-2 text-muted-foreground/80 font-mono text-sm select-none">/</span>
          <div className="flex gap-1 px-3 border-l border-border">
            {FLAG_OPTIONS.map(({ flag, label, desc }) => (
              <Button variant={flags.includes(flag) ? "default" : "ghost"} size="xs"
                key={flag}
                onClick={() => onFlagToggle(flag)}
                title={t[desc]}
                className="w-7 font-mono"
              >
                {label}
              </Button>
            ))}
          </div>
        </Card>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 text-xs font-mono min-h-5">
        <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span className={msgColor}>{status.msg}</span>
      </div>

      {/* Editor panes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card className="gap-0 py-0 flex flex-col">
          <div className="px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.testText}</span>
          </div>
          <Textarea
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            placeholder={t.typeTestText}
            spellCheck={false}
            className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
          />
        </Card>

        <Card className="gap-0 py-0 flex flex-col">
          <div className="px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.matchesTitle}</span>
          </div>
          <div
            className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words"
            dangerouslySetInnerHTML={{ __html: highlighted || `<span style="color:rgba(255,255,255,0.2)">${t.matchesHere}</span>` }}
          />
        </Card>
      </div>

      {/* Match list */}
      {matches.length > 0 && (
        <Card className="gap-0 py-0">
          <div className="px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.matchDetails}</span>
          </div>
          <div className="divide-y border-border max-h-48 overflow-auto">
            {matches.map((m, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-2 text-xs font-mono">
                <span className="text-muted-foreground/80 w-6">{i + 1}</span>
                <span className="text-success flex-1">{m.value}</span>
                <span className="text-muted-foreground/80">{t.matchIndex}: {m.index}</span>
                <span className="text-muted-foreground/80">{t.lengthLabel}{" "}{m.length}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  )
}