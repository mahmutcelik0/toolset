"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `apple
pear
strawberry
banana
orange
kiwi
grape
pineapple
peach
watermelon
apple
pear`

type SortDirection = "asc" | "desc"
type SortMethod = "alphabetical" | "length" | "numeric" | "random"
type DuplicateAction = "keep" | "remove"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function SortLines({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [direction, setDirection] = useState<SortDirection>("asc")
    const [method, setMethod] = useState<SortMethod>("alphabetical")
    const [duplicateAction, setDuplicateAction] = useState<DuplicateAction>("keep")
    const [caseSensitive, setCaseSensitive] = useState<boolean>(false)
    const [trimLines, setTrimLines] = useState<boolean>(true)
    const [removeEmptyLines, setRemoveEmptyLines] = useState<boolean>(true)
    const [stats, setStats] = useState<{
        originalLines: number
        sortedLines: number
        uniqueLines: number
    }>({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.sortHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Satırları sırala
    const sortLines = useCallback((text: string, dir: SortDirection, mtd: SortMethod, dupAction: DuplicateAction, caseSens: boolean, trim: boolean, removeEmpty: boolean) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
            setStatus({
                type: "idle",
                msg: t.enterText
            })
            return
        }

        try {
            // Satırlara ayır
            let lines = text.split('\n')

            // Orijinal satır sayısı
            const originalLines = lines.length

            // Boş satırları temizle
            if (removeEmpty) {
                lines = lines.filter(line => line.trim() !== '')
            }

            // Satırları trim'le
            if (trim) {
                lines = lines.map(line => line.trim())
            }

            // Sıralama fonksiyonu
            let sortedLines: string[]

            switch (mtd) {
                case "alphabetical":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const compareA = caseSens ? a : a.toLowerCase()
                        const compareB = caseSens ? b : b.toLowerCase()
                        return dir === "asc"
                            ? compareA.localeCompare(compareB)
                            : compareB.localeCompare(compareA)
                    })
                    break

                case "length":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const lenA = a.length
                        const lenB = b.length
                        return dir === "asc" ? lenA - lenB : lenB - lenA
                    })
                    break

                case "numeric":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const numA = parseFloat(a.trim())
                        const numB = parseFloat(b.trim())
                        if (isNaN(numA) && isNaN(numB)) return 0
                        if (isNaN(numA)) return dir === "asc" ? 1 : -1
                        if (isNaN(numB)) return dir === "asc" ? -1 : 1
                        return dir === "asc" ? numA - numB : numB - numA
                    })
                    break

                case "random":
                    sortedLines = [...lines]
                    for (let i = sortedLines.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1))
                        ;[sortedLines[i], sortedLines[j]] = [sortedLines[j], sortedLines[i]]
                    }
                    break

                default:
                    sortedLines = [...lines]
            }

            // Duplicate'leri kaldır
            let uniqueLines: string[] = []
            if (dupAction === "remove") {
                const seen = new Set<string>()
                for (const line of sortedLines) {
                    const key = caseSens ? line : line.toLowerCase()
                    if (!seen.has(key)) {
                        seen.add(key)
                        uniqueLines.push(line)
                    }
                }
            } else {
                uniqueLines = sortedLines
            }

            const result = uniqueLines.join('\n')
            setOutput(result)

            setStats({
                originalLines,
                sortedLines: sortedLines.length,
                uniqueLines: uniqueLines.length
            })

            const removedCount = sortedLines.length - uniqueLines.length
            setStatus({
                type: "ok",
                msg: removedCount > 0
                    ? format(t.dupRemoved, { count: removedCount })
                    : t.sorted,
                meta: format(t.lineChange, { from: originalLines, to: uniqueLines.length })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => sortLines(val, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines), 400)
    }, [direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // Seçenek değişikliği
    const onOptionChange = useCallback(() => {
        sortLines(input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
    }, [input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // Zamanlayıcı, seçenek güncellendikten sonraki fonksiyonu çağırmalı
    const latestOnOptionChange = useRef(onOptionChange)
    useEffect(() => {
        latestOnOptionChange.current = onOptionChange
    })

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            sortLines(SAMPLE_TEXT, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
        }
    }, [direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
        setStatus({
            type: "idle",
            msg: t.sortHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        sortLines(SAMPLE_TEXT, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast(t.noText)
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            sortLines(text, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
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

    // Yöntem seçenekleri
    const methodOptions: { value: SortMethod; label: string; icon: string }[] = [
        { value: "alphabetical", label: t.alphabetical, icon: "🔤" },
        { value: "length", label: t.byLength, icon: "📏" },
        { value: "numeric", label: t.numeric, icon: "🔢" },
        { value: "random", label: t.random, icon: "🎲" },
    ]

    // Sıralama seçenekleri
    const directionOptions: { value: SortDirection; label: string; icon: string }[] = [
        { value: "asc", label: "A-Z", icon: "⬆️" },
        { value: "desc", label: "Z-A", icon: "⬇️" },
    ]

    return (
        <div className="space-y-4">
            {/* Method Buttons */}
            <div className="flex flex-wrap gap-1.5">
                {methodOptions.map((opt) => (
                    <Button variant={method === opt.value ? "secondary" : "outline"} size="xs"
                        key={opt.value}
                        onClick={() => {
                            setMethod(opt.value)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Direction Buttons */}
            <div className="flex flex-wrap gap-1.5">
                {directionOptions.map((opt) => (
                    <Button variant={direction === opt.value ? "secondary" : "outline"} size="xs"
                        key={opt.value}
                        onClick={() => {
                            setDirection(opt.value)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => sortLines(input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)}
                    
                >
                    {t.sortLines}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}
                </Button>
                <Button variant="outline"
                    onClick={doLoadSample}
                    
                >
                    {t.sample}
                </Button>
                <Button variant="outline"
                    onClick={copyOutput}
                    
                >
                    {t.copy}
                </Button>
            </div>

            {/* Options */}
            <div className="flex flex-wrap items-center gap-4 p-3 bg-card border border-border rounded-lg">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={caseSensitive}
                        onCheckedChange={(checked) => {
                            setCaseSensitive(checked)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    />
                    {t.caseSensitive}
                </label>

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={trimLines}
                        onCheckedChange={(checked) => {
                            setTrimLines(checked)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    />
                    {t.trimLines}
                </label>

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={removeEmptyLines}
                        onCheckedChange={(checked) => {
                            setRemoveEmptyLines(checked)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    />
                    {t.removeEmpty}
                </label>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.duplicatesLabel}</label>
                    <NativeSelect
                        value={duplicateAction}
                        onChange={(e) => {
                            setDuplicateAction(e.target.value as DuplicateAction)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    >
                        <NativeSelectOption value="keep">{t.keep}</NativeSelectOption>
                        <NativeSelectOption value="remove">{t.remove}</NativeSelectOption>
                    </NativeSelect>
                </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.originalLines > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-card p-3 rounded-lg border border-border">
          <span className="text-muted-foreground">
            {t.originalLabel}{" "}<span className="text-foreground">{stats.originalLines}</span>
          </span>
                    <span className="text-muted-foreground">
            {t.sortedLabel}{" "}<span className="text-foreground">{stats.sortedLines}</span>
          </span>
                    <span className="text-muted-foreground">
            {t.uniqueLabel}{" "}<span className="text-success">{stats.uniqueLines}</span>
          </span>
                    {stats.sortedLines > 0 && stats.uniqueLines < stats.sortedLines && (
                        <span className="text-warning">
              {stats.sortedLines - stats.uniqueLines}{" "}{t.duplicatesRemovedWord}
            </span>
                    )}
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
                        <div className="flex gap-1">
                            <span className="text-xs text-muted-foreground/80">{stats.originalLines}{" "}{t.lineWord}</span>
                            <Button variant="outline" size="xs"
                                onClick={handlePaste}
                                
                            >
                                {t.paste}
                            </Button>
                        </div>
                    </CardHeader>
                    <Textarea
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder={t.enterTextPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.output}</span>
                        <div className="flex gap-1">
                            <span className="text-xs text-muted-foreground/80">{stats.uniqueLines}{" "}{t.lineWord}</span>
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-foreground/90 break-all">
              {output || t.sortedHere}
            </span>
                    </div>
                </Card>
            </div>

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.sortMethods}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.alphaIcon}</span>
                        <br />{t.alphaInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.lengthIcon}</span>
                        <br />{t.lengthInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.numericIcon}</span>
                        <br />{t.numericInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.randomIcon}</span>
                        <br />{t.randomInfo}
                    </div>
                </div>
            </Card>

        </div>
    )
}