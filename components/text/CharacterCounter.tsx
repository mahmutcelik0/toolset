"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { splitWords } from "@/lib/text"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `Hello World! This is a character counter test text.
It shows the number of characters, spaces and other statistics.
1234567890
!@#$%^&*()
Hello`

interface CharStats {
    totalChars: number
    charsNoSpaces: number
    letters: number
    digits: number
    spaces: number
    punctuation: number
    specialChars: number
    lines: number
    words: number
    bytes: number
    characterFrequency: Record<string, number>
    mostUsedChar: string
    leastUsedChar: string
}

export default function CharacterCounter({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [stats, setStats] = useState<CharStats | null>(null)
    const [status, setStatus] = useState<{
        type: "idle" | "ok" | "error"
        msg: string
    }>({
        type: "idle",
        msg: t.typeOrPaste
    })
    
    const [showFrequency, setShowFrequency] = useState<boolean>(true)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Karakter istatistiklerini hesapla
    const calculateStats = useCallback((text: string): CharStats => {
        // Temel istatistikler
        const totalChars = text.length
        const charsNoSpaces = text.replace(/\s/g, '').length
        const lines = text.split('\n').length
        const words = splitWords(text).length

        // Karakter kategorileri
        let letters = 0
        let digits = 0
        let spaces = 0
        let punctuation = 0
        let specialChars = 0

        const punctuationSet = new Set(['.', ',', '!', '?', ';', ':', '"', "'", '`', '(', ')', '[', ']', '{', '}', '…', '—', '–'])

        for (const char of text) {
            if (char === ' ') {
                spaces++
            } else if (/\p{L}/u.test(char)) {
                letters++
            } else if (/[0-9]/.test(char)) {
                digits++
            } else if (punctuationSet.has(char)) {
                punctuation++
            } else {
                specialChars++
            }
        }

        // Byte boyutu (UTF-8)
        const encoder = new TextEncoder()
        const bytes = encoder.encode(text).length

        // Karakter frekansı
        const charFreq: Record<string, number> = {}
        for (const char of text) {
            if (char.trim()) {
                charFreq[char] = (charFreq[char] || 0) + 1
            }
        }

        // En çok ve en az kullanılan karakter
        let mostUsedChar = ""
        let leastUsedChar = ""
        let maxCount = 0
        let minCount = Infinity

        for (const [char, count] of Object.entries(charFreq)) {
            if (count > maxCount) {
                maxCount = count
                mostUsedChar = char
            }
            if (count < minCount) {
                minCount = count
                leastUsedChar = char
            }
        }

        return {
            totalChars,
            charsNoSpaces,
            letters,
            digits,
            spaces,
            punctuation,
            specialChars,
            lines,
            words,
            bytes,
            characterFrequency: charFreq,
            mostUsedChar,
            leastUsedChar
        }
    }, [])

    // Metin değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => {
            if (val.trim()) {
                const result = calculateStats(val)
                setStats(result)
                setStatus({
                    type: "ok",
                    msg: format(t.charsWords, { chars: result.totalChars, words: result.words })
                })
            } else {
                setStats(null)
                setStatus({
                    type: "idle",
                    msg: t.typeOrPaste
                })
            }
        }, 300)
    }, [calculateStats, t])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const result = calculateStats(SAMPLE_TEXT)
            setStats(result)
            setStatus({
                type: "ok",
                msg: format(t.charsWords, { chars: result.totalChars, words: result.words })
            })
        }
    }, [calculateStats, t])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyStats = () => {
        if (!stats) {
            showToast(t.noStats)
            return
        }
        const text = format(t.statsReport, { total: stats.totalChars, noSpaces: stats.charsNoSpaces, letters: stats.letters, digits: stats.digits, spaces: stats.spaces, punctuation: stats.punctuation, special: stats.specialChars, lines: stats.lines, words: stats.words, bytes: stats.bytes, most: stats.mostUsedChar, mostCount: stats.characterFrequency[stats.mostUsedChar] || 0, least: stats.leastUsedChar, leastCount: stats.characterFrequency[stats.leastUsedChar] || 0 }).trim()
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            if (text.trim()) {
                const result = calculateStats(text)
                setStats(result)
                setStatus({
                    type: "ok",
                    msg: format(t.charsWords, { chars: result.totalChars, words: result.words })
                })
            }
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Temizle
    const doClear = () => {
        setInput("")
        setStats(null)
        setStatus({
            type: "idle",
            msg: t.typeOrPaste
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        const result = calculateStats(SAMPLE_TEXT)
        setStats(result)
        setStatus({
            type: "ok",
            msg: format(t.charsWords, { chars: result.totalChars, words: result.words })
        })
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

    // Ana istatistik kartları
    const statCards = stats ? [
        { label: t.totalChars, value: stats.totalChars, icon: "📝" },
        { label: t.charsNoSpaces, value: stats.charsNoSpaces, icon: "🔤" },
        { label: t.letters, value: stats.letters, icon: "📖" },
        { label: t.digits, value: stats.digits, icon: "🔢" },
        { label: t.spaceTitle, value: stats.spaces, icon: "␣" },
        { label: t.punctuation, value: stats.punctuation, icon: "❓" },
        { label: t.specialChars, value: stats.specialChars, icon: "⚡" },
        { label: t.lineTitle, value: stats.lines, icon: "📄" },
        { label: t.wordTitle, value: stats.words, icon: "📝" },
        { label: t.bytes, value: stats.bytes, icon: "💾" },
    ] : []

    // Renkli kartlar için renk paleti
    const cardColors = [
        "border-secondary",
        "border-success/30",
        "border-secondary",
        "border-purple-500/30",
        "border-pink-500/30",
        "border-orange-500/30",
        "border-cyan-500/30",
        "border-teal-500/30",
        "border-rose-500/30",
        "border-warning/30",
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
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
                    onClick={copyStats}
                    
                >
                    {t.copyStats}
                </Button>
                <Button variant={showFrequency ? "secondary" : "outline"}
                    onClick={() => setShowFrequency(!showFrequency)}
                    
                >
                    {showFrequency ? t.hideFrequency : t.showFrequency}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
            </div>

            {/* Editor */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.textInput}</span>
                    <Button variant="outline" size="xs"
                        onClick={handlePaste}
                        
                    >
                        {t.paste}
                    </Button>
                </CardHeader>
                <Textarea
                    value={input}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder={t.typeOrPastePlaceholder}
                    spellCheck={false}
                    className="w-full min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Stats Cards */}
            {stats && (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {statCards.map((card, index) => (
                            <div
                                key={index}
                                className={`bg-card border ${cardColors[index % cardColors.length]} rounded-xl p-4 text-center`}
                            >
                                <div className="text-2xl mb-1">{card.icon}</div>
                                <div className="text-2xl font-bold text-foreground">{card.value}</div>
                                <div className="text-xs text-muted-foreground mt-1">{card.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* En Çok/En Az Kullanılan Karakter */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-card border border-success/20 rounded-xl p-4">
                            <div className="text-xs text-muted-foreground">{t.mostUsed}</div>
                            <div className="flex items-center gap-3 mt-1">
                <span className="text-3xl font-mono text-success">
                  {stats.mostUsedChar || "-"}
                </span>
                                <span className="text-sm text-muted-foreground">
                  {stats.mostUsedChar && stats.characterFrequency[stats.mostUsedChar]}{" "}{t.times}
                </span>
                            </div>
                        </div>
                        <div className="bg-card border border-warning/20 rounded-xl p-4">
                            <div className="text-xs text-muted-foreground">{t.leastUsed}</div>
                            <div className="flex items-center gap-3 mt-1">
                <span className="text-3xl font-mono text-warning">
                  {stats.leastUsedChar || "-"}
                </span>
                                <span className="text-sm text-muted-foreground">
                  {stats.leastUsedChar && stats.characterFrequency[stats.leastUsedChar]}{" "}{t.times}
                </span>
                            </div>
                        </div>
                    </div>

                    {/* Karakter Frekansı */}
                    {showFrequency && Object.keys(stats.characterFrequency).length > 0 && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.charFrequency}</span>
                                <span className="text-xs text-muted-foreground/80">{Object.keys(stats.characterFrequency).length}{" "}{t.uniqueCharsWord}</span>
                            </CardHeader>
                            <div className="p-4 max-h-64 overflow-auto">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([char, count]) => {
                                            // Karakteri güvenli göster
                                            const displayChar = char === ' ' ? '␣' : char === '\n' ? '↵' : char === '\t' ? '→' : char
                                            return (
                                                <div key={char} className="flex items-center justify-between bg-foreground/5 px-3 py-2 rounded-lg">
                                                    <span className="font-mono text-foreground/80 text-lg">{displayChar}</span>
                                                    <span className="text-warning font-mono text-sm ml-2">{count}</span>
                                                </div>
                                            )
                                        })}
                                </div>
                            </div>
                        </Card>
                    )}

                    {/* Karakter Dağılımı Grafiği (bar chart) */}
                    {showFrequency && Object.keys(stats.characterFrequency).length > 0 && (
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.charDistribution}</span>
                            </div>
                            <div className="p-4">
                                <div className="space-y-1">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 20)
                                        .map(([char, count]) => {
                                            const maxCount = Math.max(...Object.values(stats.characterFrequency))
                                            const percentage = (count / maxCount) * 100
                                            const displayChar = char === ' ' ? '␣' : char === '\n' ? '↵' : char === '\t' ? '→' : char
                                            return (
                                                <div key={char} className="flex items-center gap-2">
                                                    <span className="w-8 text-center font-mono text-muted-foreground text-sm">{displayChar}</span>
                                                    <div className="flex-1 h-5 bg-foreground/5 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-secondary to-primary rounded-full transition-all duration-300"
                                                            style={{ width: `${Math.max(1, percentage)}%` }}
                                                        />
                                                    </div>
                                                    <span className="w-8 text-right font-mono text-muted-foreground text-sm">{count}</span>
                                                </div>
                                            )
                                        })}
                                </div>
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.charInfo}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.totalCharsIcon}</span>
                        <br />{t.totalCharsDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.lettersDigitsIcon}</span>
                        <br />{t.lettersDigitsDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.frequencyIcon}</span>
                        <br />{t.frequencyDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}