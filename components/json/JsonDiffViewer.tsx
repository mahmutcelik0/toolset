"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { diff, type Diff } from "deep-diff"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_LEFT = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": true,
    "roles": ["admin", "editor"]
  },
  "total": 42
}`

const SAMPLE_RIGHT = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": false,
    "roles": ["admin", "viewer", "editor"],
    "phone": "+15551234567"
  },
  "total": 42,
  "last_login": "2026-01-01"
}`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface DiffStats {
    added: number
    removed: number
    changed: number
    total: number
}

// Deep-Diff tipleri
type DiffKind = 'N' | 'D' | 'E' | 'A'

interface DiffItem {
    kind: DiffKind
    path?: (string | number)[]
    lhs?: unknown
    rhs?: unknown
    item?: DiffItem
    index?: number
}

// Diff sonucunu güvenli bir şekilde dönüştür
function convertDiff(d: Diff<unknown, unknown>): DiffItem {
    const result: DiffItem = {
        kind: d.kind as DiffKind,
        path: d.path
    }

    // Her diff tipine göre farklı özellikleri kontrol et
    if ('lhs' in d) {
        result.lhs = d.lhs
    }
    if ('rhs' in d) {
        result.rhs = d.rhs
    }
    if ('item' in d && d.item) {
        result.item = convertDiff(d.item)
    }
    if ('index' in d) {
        result.index = d.index
    }

    return result
}

export default function JsonDiffViewer({ t }: { t: Dictionary["components"]["json"] }) {
    const [left, setLeft] = useState<string>(SAMPLE_LEFT)
    const [right, setRight] = useState<string>(SAMPLE_RIGHT)
    const [diffResult, setDiffResult] = useState<DiffItem[]>([])
    const [stats, setStats] = useState<DiffStats>({ added: 0, removed: 0, changed: 0, total: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.diffHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Diff hesapla
    const computeDiff = useCallback((l: string, r: string) => {
        if (!l.trim() || !r.trim()) {
            setDiffResult([])
            setStats({ added: 0, removed: 0, changed: 0, total: 0 })
            setStatus({
                type: "idle",
                msg: t.bothJson
            })
            return
        }

        try {
            const leftObj = JSON.parse(l)
            const rightObj = JSON.parse(r)
            const diffs = diff(leftObj, rightObj) || []

            // Diff sonuçlarını güvenli bir şekilde dönüştür
            const typedDiffs: DiffItem[] = diffs.map((d: Diff<unknown, unknown>) => convertDiff(d))

            setDiffResult(typedDiffs)

            // İstatistikleri hesapla
            let added = 0, removed = 0, changed = 0
            typedDiffs.forEach((d) => {
                if (d.kind === 'N') added++
                else if (d.kind === 'D') removed++
                else if (d.kind === 'E') changed++
                else if (d.kind === 'A' && d.item) {
                    if (d.item.kind === 'N') added++
                    else if (d.item.kind === 'D') removed++
                    else if (d.item.kind === 'E') changed++
                }
            })

            setStats({ added, removed, changed, total: typedDiffs.length })

            if (typedDiffs.length === 0) {
                setStatus({
                    type: "ok",
                    msg: t.identical
                })
            } else {
                setStatus({
                    type: "ok",
                    msg: format(t.diffsFound, { count: typedDiffs.length }),
                    meta: format(t.diffSummary, { added, removed, changed })
                })
            }
        } catch (e) {
            const error = e as Error
            setDiffResult([])
            setStats({ added: 0, removed: 0, changed: 0, total: 0 })
            setStatus({
                type: "error",
                msg: format(t.invalidJsonError, { error: error.message })
            })
        }
    }, [t])

    // Sol input değişikliği
    const onLeftChange = useCallback((val: string) => {
        setLeft(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(val, right), 300)
    }, [right, computeDiff])

    // Sağ input değişikliği
    const onRightChange = useCallback((val: string) => {
        setRight(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(left, val), 300)
    }, [left, computeDiff])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            computeDiff(SAMPLE_LEFT, SAMPLE_RIGHT)
        }
    }, [computeDiff])

    // Temizle
    const doClear = () => {
        setLeft("")
        setRight("")
        setDiffResult([])
        setStats({ added: 0, removed: 0, changed: 0, total: 0 })
        setStatus({
            type: "idle",
            msg: t.bothJson
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setLeft(SAMPLE_LEFT)
        setRight(SAMPLE_RIGHT)
        computeDiff(SAMPLE_LEFT, SAMPLE_RIGHT)
    }

    // Yer değiştir
    const doSwap = () => {
        const temp = left
        setLeft(right)
        setRight(temp)
        computeDiff(right, temp)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyDiff = () => {
        if (diffResult.length === 0) {
            showToast(t.noDiffToCopy)
            return
        }
        const text = JSON.stringify(diffResult, null, 2)
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır - Sol
    const handlePasteLeft = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setLeft(text)
            computeDiff(text, right)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Yapıştır - Sağ
    const handlePasteRight = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setRight(text)
            computeDiff(left, text)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-success"
        if (status.type === "error") return "bg-destructive"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-success"
        if (status.type === "error") return "text-destructive"
        return "text-muted-foreground"
    }

    // Diff içeriğini güvenli şekilde göster
    const getDiffContent = (d: DiffItem): string => {
        if (d.kind === 'N') {
            return `+ ${JSON.stringify(d.rhs)}`
        } else if (d.kind === 'D') {
            return `- ${JSON.stringify(d.lhs)}`
        } else if (d.kind === 'E') {
            return `${JSON.stringify(d.lhs)} → ${JSON.stringify(d.rhs)}`
        } else if (d.kind === 'A' && d.item) {
            const itemContent = d.item.kind === 'N'
                ? `+ ${JSON.stringify(d.item.rhs)}`
                : d.item.kind === 'D'
                    ? `- ${JSON.stringify(d.item.lhs)}`
                    : d.item.kind === 'E'
                        ? `${JSON.stringify(d.item.lhs)} → ${JSON.stringify(d.item.rhs)}`
                        : t.unknownChange
            return format(t.arrayItem, { index: d.index ?? '?', change: itemContent })
        }
        return t.unknownChange
    }

    // Diff sonuçlarını render et
    const renderDiff = () => {
        if (diffResult.length === 0) {
            return <div className="text-muted-foreground text-center py-8">{t.noDiff}</div>
        }

        return (
            <div className="space-y-2">
                {diffResult.map((d: DiffItem, i: number) => {
                    let color: string, label: string, icon: string
                    const path = d.path ? d.path.join('.') : 'root'

                    if (d.kind === 'N') {
                        color = 'bg-success/20 border-success/30'
                        label = t.added
                        icon = '➕'
                    } else if (d.kind === 'D') {
                        color = 'bg-destructive/20 border-destructive/30'
                        label = t.removed
                        icon = '➖'
                    } else if (d.kind === 'E') {
                        color = 'bg-warning/20 border-warning/30'
                        label = t.changed
                        icon = '✏️'
                    } else if (d.kind === 'A') {
                        color = 'bg-secondary/35 border-secondary'
                        label = t.arrayChange
                        icon = '📋'
                    } else {
                        color = 'bg-foreground/5 border-border'
                        label = t.unknown
                        icon = '❓'
                    }

                    const content = getDiffContent(d)

                    return (
                        <div key={i} className={`p-3 rounded-lg border ${color} text-sm font-mono`}>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs">{icon}</span>
                                <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
                                <span className="text-muted-foreground/80">→</span>
                                <span className="text-foreground/70">{path}</span>
                            </div>
                            <div className="text-foreground/90 break-all">
                                {content}
                            </div>
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => computeDiff(left, right)}
                    
                >
                    {t.compare}{" "}</Button>
                <Button variant="outline"
                    onClick={doSwap}
                    
                >
                    {t.swap}{" "}</Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}{" "}</Button>
                <Button variant="outline"
                    onClick={doLoadSample}
                    
                >
                    {t.sample}{" "}</Button>
                <Button variant="outline"
                    onClick={copyDiff}
                    
                >
                    {t.copyDiff}{" "}</Button>
            </div>

            {/* Status & Stats */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {diffResult.length > 0 && (
                <div className="flex gap-4 text-xs font-mono bg-card p-3 rounded-lg border border-border">
                    <span className="text-success">+{stats.added}{" "}{t.addedUnit}</span>
                    <span className="text-destructive">-{stats.removed}{" "}{t.removedUnit}</span>
                    <span className="text-warning">~{stats.changed}{" "}{t.changedUnit}</span>
                    <span className="text-muted-foreground">{t.totalLabel}{" "}{stats.total}{" "}{t.diffUnit}</span>
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Left */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.left}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePasteLeft}
                            
                        >
                            {t.paste}{" "}</Button>
                    </CardHeader>
                    <Textarea
                        value={left}
                        onChange={(e) => onLeftChange(e.target.value)}
                        placeholder='{ "key": "value" }'
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Right */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.right}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePasteRight}
                            
                        >
                            {t.paste}{" "}</Button>
                    </CardHeader>
                    <Textarea
                        value={right}
                        onChange={(e) => onRightChange(e.target.value)}
                        placeholder='{ "key": "value" }'
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Diff Results */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.differences}</span>
                    <span className="text-xs text-muted-foreground/80">{diffResult.length}{" "}{t.diffUnit}</span>
                </CardHeader>
                <div className="p-4 max-h-96 overflow-auto">
                    {renderDiff()}
                </div>
            </Card>

        </div>
    )
}