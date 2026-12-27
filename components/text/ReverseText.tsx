"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { reverseEachWord, reverseGraphemes } from "@/lib/text"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `Hello World!
This is a reverse text test.
1234567890
!@#$%^&*()
Hello`

type ReverseMode = "full" | "words" | "lines" | "characters"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function ReverseText({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<ReverseMode>("full")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.reverseHint
    })
    
    const [stats, setStats] = useState<{
        originalLength: number
        reversedLength: number
    }>({ originalLength: 0, reversedLength: 0 })
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Metni ters çevir
    const reverseText = useCallback((text: string, reverseMode: ReverseMode) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLength: 0, reversedLength: 0 })
            setStatus({
                type: "idle",
                msg: t.enterText
            })
            return
        }

        try {
            let result = ""
            const originalLength = text.length

            switch (reverseMode) {
                case "full":
                    // Tüm metni ters çevir
                    result = reverseGraphemes(text)
                    break

                case "words":
                    // Kelimeleri ters çevir (kelime sırasını değil, her kelimeyi ters çevir)
                    result = reverseEachWord(text)
                    break

                case "lines":
                    // Satır sırasını ters çevir
                    result = text.split('\n').reverse().join('\n')
                    break

                case "characters":
                    // Karakterleri ters çevir (emoji'leri koruyarak)
                    result = reverseGraphemes(text)
                    break

                default:
                    result = reverseGraphemes(text)
            }

            setOutput(result)
            setStats({
                originalLength,
                reversedLength: result.length
            })

            const modeLabels: Record<ReverseMode, string> = {
                full: t.modeFull,
                words: t.modeWords,
                lines: t.modeLines,
                characters: t.modeChars
            }

            setStatus({
                type: "ok",
                msg: format(t.reversedDone, { mode: modeLabels[reverseMode] }),
                meta: format(t.charChange, { from: originalLength, to: result.length })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLength: 0, reversedLength: 0 })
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
        debounce.current = setTimeout(() => reverseText(val, mode), 300)
    }, [mode, reverseText])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: ReverseMode) => {
        setMode(newMode)
        reverseText(input, newMode)
    }, [input, reverseText])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            reverseText(SAMPLE_TEXT, mode)
        }
    }, [mode, reverseText])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLength: 0, reversedLength: 0 })
        setStatus({
            type: "idle",
            msg: t.reverseHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        reverseText(SAMPLE_TEXT, mode)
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
            reverseText(text, mode)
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
    const modeOptions: { value: ReverseMode; label: string; description: string; icon: string }[] = [
        { value: "full", label: t.modeFull, description: t.modeFullDesc, icon: "🔄" },
        { value: "words", label: t.modeWords, description: t.modeWordsDesc, icon: "📝" },
        { value: "lines", label: t.modeLines, description: t.modeLinesDesc, icon: "📄" },
        { value: "characters", label: t.modeChars, description: t.modeCharsDesc, icon: "🔤" },
    ]

    return (
        <div className="space-y-4">
            {/* Mode buttons */}
            <div className="flex flex-wrap gap-1.5">
                {modeOptions.map((opt) => (
                    <Button variant={mode === opt.value ? "secondary" : "outline"} size="xs"
                        key={opt.value}
                        onClick={() => onModeChange(opt.value)}
                        
                        title={opt.description}
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => reverseText(input, mode)}
                    
                >
                    {t.reverse}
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

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.originalLength > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-card p-3 rounded-lg border border-border">
          <span className="text-muted-foreground">
            {t.originalLabel}{" "}<span className="text-foreground">{stats.originalLength}</span>
          </span>
                    <span className="text-muted-foreground">
            {t.reversedLabel}{" "}<span className="text-foreground">{stats.reversedLength}</span>
          </span>
                    {stats.originalLength === stats.reversedLength && (
                        <span className="text-success">{t.sameSize}</span>
                    )}
                    {stats.originalLength !== stats.reversedLength && (
                        <span className="text-warning">
              {t.diffLabel}{" "}{Math.abs(stats.originalLength - stats.reversedLength)}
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
                            <span className="text-xs text-muted-foreground/80">{stats.originalLength}{" "}{t.charWord}</span>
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
                            <span className="text-xs text-muted-foreground/80">{stats.reversedLength}{" "}{t.charWord}</span>
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-foreground/90 break-all whitespace-pre-wrap">
              {output || t.reversedHere}
            </span>
                    </div>
                </Card>
            </div>

            {/* Mode Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.reverseMethods}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.fullIcon}</span>
                        <br />{t.fullInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.wordsIcon}</span>
                        <br />{t.wordsInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.linesIcon}</span>
                        <br />{t.linesInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.charsIcon}</span>
                        <br />{t.charsInfo}
                    </div>
                </div>
            </Card>

        </div>
    )
}