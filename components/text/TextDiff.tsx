"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { diffSequence } from "@/lib/diff"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT1 = `Hello World!
This is a test text.
Built with React.
Line insertion test.
This line will change.
Last line.`

const SAMPLE_TEXT2 = `Hello World!
This is a test text.
Built with Next.js.
Line insertion test.
This line has changed.
A newly added line.
Last line.`

type DiffMode = "lines" | "words" | "characters"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface DiffResult {
    type: "added" | "removed" | "unchanged"
    content: string
    lineNumber?: number
}

export default function TextDiff({ t }: { t: Dictionary["components"]["text"] }) {
    const [text1, setText1] = useState<string>(SAMPLE_TEXT1)
    const [text2, setText2] = useState<string>(SAMPLE_TEXT2)
    const [diffResult, setDiffResult] = useState<DiffResult[]>([])
    const [mode, setMode] = useState<DiffMode>("lines")
    const [stats, setStats] = useState<{
        added: number
        removed: number
        unchanged: number
    }>({ added: 0, removed: 0, unchanged: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.diffHint
    })
    
    const [sideBySide, setSideBySide] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    const diffLines = (a: string, b: string): DiffResult[] => diffSequence(a.split('\n'), b.split('\n'))
    const diffWords = (a: string, b: string): DiffResult[] => diffSequence(a.split(/\s+/).filter(Boolean), b.split(/\s+/).filter(Boolean))
    const diffCharacters = (a: string, b: string): DiffResult[] => diffSequence([...a], [...b])

    // Ana diff fonksiyonu
    const computeDiff = useCallback((a: string, b: string, diffMode: DiffMode) => {
        if (!a.trim() || !b.trim()) {
            setDiffResult([])
            setStats({ added: 0, removed: 0, unchanged: 0 })
            setStatus({
                type: "idle",
                msg: !a.trim() && !b.trim() ? t.enterBoth : !a.trim() ? t.enterFirst : t.enterSecond
            })
            return
        }

        try {
            let result: DiffResult[] = []

            switch (diffMode) {
                case "lines":
                    result = diffLines(a, b)
                    break
                case "words":
                    result = diffWords(a, b)
                    break
                case "characters":
                    result = diffCharacters(a, b)
                    break
                default:
                    result = diffLines(a, b)
            }

            setDiffResult(result)

            const added = result.filter(r => r.type === "added").length
            const removed = result.filter(r => r.type === "removed").length
            const unchanged = result.filter(r => r.type === "unchanged").length

            setStats({ added, removed, unchanged })

            const modeLabels: Record<DiffMode, string> = {
                lines: t.lineTitle,
                words: t.wordTitle,
                characters: t.characterTitle
            }

            setStatus({
                type: "ok",
                msg: format(t.diffDone, { mode: modeLabels[diffMode] }),
                meta: format(t.diffSummary, { added, removed, unchanged })
            })
        } catch (e) {
            const error = e as Error
            setDiffResult([])
            setStats({ added: 0, removed: 0, unchanged: 0 })
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [t])

    // Metin değişikliği
    const onText1Change = useCallback((val: string) => {
        setText1(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(val, text2, mode), 300)
    }, [text2, mode, computeDiff])

    const onText2Change = useCallback((val: string) => {
        setText2(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(text1, val, mode), 300)
    }, [text1, mode, computeDiff])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: DiffMode) => {
        setMode(newMode)
        computeDiff(text1, text2, newMode)
    }, [text1, text2, computeDiff])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            computeDiff(SAMPLE_TEXT1, SAMPLE_TEXT2, mode)
        }
    }, [mode, computeDiff])

    // Temizle
    const doClear = () => {
        setText1("")
        setText2("")
        setDiffResult([])
        setStats({ added: 0, removed: 0, unchanged: 0 })
        setStatus({
            type: "idle",
            msg: t.diffHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setText1(SAMPLE_TEXT1)
        setText2(SAMPLE_TEXT2)
        computeDiff(SAMPLE_TEXT1, SAMPLE_TEXT2, mode)
    }

    // Yer değiştir
    const doSwap = () => {
        const temp = text1
        setText1(text2)
        setText2(temp)
        computeDiff(text2, temp, mode)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (diffResult.length === 0) {
            showToast(t.noResult)
            return
        }
        const text = diffResult.map(r => `${r.type}: ${r.content}`).join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste1 = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setText1(text)
            computeDiff(text, text2, mode)
        } catch {
            showToast(t.clipboardError)
        }
    }

    const handlePaste2 = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setText2(text)
            computeDiff(text1, text, mode)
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

    // Mode seçenekleri
    const modeOptions: { value: DiffMode; label: string; icon: string }[] = [
        { value: "lines", label: t.lineTitle, icon: "📄" },
        { value: "words", label: t.wordTitle, icon: "📝" },
        { value: "characters", label: t.characterTitle, icon: "🔤" },
    ]

    // Diff sonucunu render et
    const renderDiffResult = () => {
        if (diffResult.length === 0) {
            return <div className="text-muted-foreground text-center py-8">{t.diffHere}</div>
        }

        return (
            <div className="space-y-0.5 font-mono text-sm">
                {diffResult.map((item, index) => {
                    let bgColor = ""
                    let textColor = ""
                    let prefix = ""

                    if (item.type === "added") {
                        bgColor = "bg-success/20"
                        textColor = "text-success"
                        prefix = "+ "
                    } else if (item.type === "removed") {
                        bgColor = "bg-destructive/20"
                        textColor = "text-destructive"
                        prefix = "- "
                    } else {
                        bgColor = "bg-foreground/5"
                        textColor = "text-muted-foreground"
                        prefix = "  "
                    }

                    return (
                        <div key={index} className={`${bgColor} px-3 py-1 rounded ${textColor}`}>
                            <span className="opacity-50 select-none">{prefix}</span>
                            {item.content || " "}
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Mode buttons */}
            <div className="flex flex-wrap gap-1.5">
                {modeOptions.map((opt) => (
                    <Button variant={mode === opt.value ? "secondary" : "outline"} size="xs"
                        key={opt.value}
                        onClick={() => onModeChange(opt.value)}
                        
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => computeDiff(text1, text2, mode)}
                    
                >
                    {t.compare}
                </Button>
                <Button variant="outline"
                    onClick={doSwap}
                    
                >
                    {t.swap}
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
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
                </Button>
                <Button variant={sideBySide ? "secondary" : "outline"}
                    onClick={() => setSideBySide(!sideBySide)}
                    
                >
                    {sideBySide ? t.viewUnified : t.viewSplit}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.added > 0 || stats.removed > 0 || stats.unchanged > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-card p-3 rounded-lg border border-border">
                    <span className="text-success">+{stats.added}{" "}{t.added}</span>
                    <span className="text-destructive">-{stats.removed}{" "}{t.removed}</span>
                    <span className="text-muted-foreground">{stats.unchanged}{" "}{t.same}</span>
                    <span className="text-muted-foreground">{t.totalLabel}{" "}{stats.added + stats.removed + stats.unchanged}{" "}{t.differences}</span>
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Text 1 */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.text1}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePaste1}
                            
                        >
                            {t.paste}
                        </Button>
                    </CardHeader>
                    <Textarea
                        value={text1}
                        onChange={(e) => onText1Change(e.target.value)}
                        placeholder={t.firstPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Text 2 */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.text2}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePaste2}
                            
                        >
                            {t.paste}
                        </Button>
                    </CardHeader>
                    <Textarea
                        value={text2}
                        onChange={(e) => onText2Change(e.target.value)}
                        placeholder={t.secondPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Diff Result */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.differencesTitle}</span>
                    <span className="text-xs text-muted-foreground/80">
            {diffResult.length} {mode === "lines" ? t.lineWord : mode === "words" ? t.wordWord : t.charWord}
          </span>
                </CardHeader>
                <div className="p-4 max-h-80 overflow-auto">
                    {renderDiffResult()}
                </div>
            </Card>

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.diffInfo}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.lineIcon}</span>
                        <br />{t.lineDiffDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.wordIcon}</span>
                        <br />{t.wordDiffDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.charIcon}</span>
                        <br />{t.charDiffDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}