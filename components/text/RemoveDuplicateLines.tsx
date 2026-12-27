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

const SAMPLE_TEXT = `John Smith
Jane Doe
Alice Brown
John Smith
Jane Doe
Bob Wilson
John Smith
Carol White
Jane Doe
David Lee`

type SortOrder = "none" | "asc" | "desc"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function RemoveDuplicateLines({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [caseSensitive, setCaseSensitive] = useState<boolean>(true)
    const [trimLines, setTrimLines] = useState<boolean>(true)
    const [removeEmptyLines, setRemoveEmptyLines] = useState<boolean>(true)
    const [sortOrder, setSortOrder] = useState<SortOrder>("none")
    const [stats, setStats] = useState<{
        originalLines: number
        uniqueLines: number
        removedLines: number
    }>({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.dedupeHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Duplicate satırları temizle
    const removeDuplicates = useCallback((text: string, caseSens: boolean, trim: boolean, removeEmpty: boolean, sort: SortOrder) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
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

            // Benzersiz satırları bul
            const seen = new Set<string>()
            const uniqueLines: string[] = []

            for (const line of lines) {
                const key = caseSens ? line : line.toLowerCase()
                if (!seen.has(key)) {
                    seen.add(key)
                    uniqueLines.push(line)
                }
            }

            // Sıralama
            const sortedLines = [...uniqueLines]
            if (sort === "asc") {
                sortedLines.sort((a, b) => {
                    const compareA = caseSens ? a : a.toLowerCase()
                    const compareB = caseSens ? b : b.toLowerCase()
                    return compareA.localeCompare(compareB)
                })
            } else if (sort === "desc") {
                sortedLines.sort((a, b) => {
                    const compareA = caseSens ? a : a.toLowerCase()
                    const compareB = caseSens ? b : b.toLowerCase()
                    return compareB.localeCompare(compareA)
                })
            }

            const result = sortedLines.join('\n')
            setOutput(result)

            const removedLines = originalLines - sortedLines.length
            setStats({
                originalLines,
                uniqueLines: sortedLines.length,
                removedLines
            })

            setStatus({
                type: "ok",
                msg: removedLines > 0
                    ? format(t.dupRemoved, { count: removedLines })
                    : t.noDuplicates,
                meta: format(t.lineChange, { from: originalLines, to: sortedLines.length })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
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
        debounce.current = setTimeout(() => removeDuplicates(val, caseSensitive, trimLines, removeEmptyLines, sortOrder), 400)
    }, [caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // Seçenek değişikliği
    const onOptionChange = useCallback(() => {
        removeDuplicates(input, caseSensitive, trimLines, removeEmptyLines, sortOrder)
    }, [input, caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // Zamanlayıcı, seçenek güncellendikten sonraki fonksiyonu çağırmalı
    const latestOnOptionChange = useRef(onOptionChange)
    useEffect(() => {
        latestOnOptionChange.current = onOptionChange
    })

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            removeDuplicates(SAMPLE_TEXT, caseSensitive, trimLines, removeEmptyLines, sortOrder)
        }
    }, [caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
        setStatus({
            type: "idle",
            msg: t.dedupeHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        removeDuplicates(SAMPLE_TEXT, caseSensitive, trimLines, removeEmptyLines, sortOrder)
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
            removeDuplicates(text, caseSensitive, trimLines, removeEmptyLines, sortOrder)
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

    // Sıralama seçenekleri
    const sortOptions: { value: SortOrder; label: string }[] = [
        { value: "none", label: t.noSort },
        { value: "asc", label: "A-Z" },
        { value: "desc", label: "Z-A" },
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => removeDuplicates(input, caseSensitive, trimLines, removeEmptyLines, sortOrder)}
                    
                >
                    {t.removeDuplicates}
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
                    <label className="text-xs text-muted-foreground">{t.sortLabel}</label>
                    <NativeSelect
                        value={sortOrder}
                        onChange={(e) => {
                            setSortOrder(e.target.value as SortOrder)
                            setTimeout(() => latestOnOptionChange.current(), 100)
                        }}
                        
                    >
                        {sortOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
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
            {t.uniqueLabel}{" "}<span className="text-success">{stats.uniqueLines}</span>
          </span>
                    <span className="text-muted-foreground">
            {t.removedLabel}{" "}<span className="text-destructive">{stats.removedLines}</span>
          </span>
                    {stats.removedLines > 0 && (
                        <span className="text-warning">
              %{Math.round((stats.removedLines / stats.originalLines) * 100)}{" "}{t.reduced}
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
              {output || t.cleanedHere}
            </span>
                    </div>
                </Card>
            </div>

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.info}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.howItWorks}</span>
                        <br />{t.howItWorksDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.optionsIcon}</span>
                        <br />{t.optionsDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.useCasesIcon}</span>
                        <br />{t.useCasesDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.tipIcon}</span>
                        <br />{t.tipDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}