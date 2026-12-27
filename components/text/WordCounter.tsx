"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { splitWords } from "@/lib/text"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `Hello World! This is a word counter test text.
It shows the number of words, characters and other statistics.
1234567890
!@#$%^&*()
Hello`

type CountMode = "all" | "words" | "characters" | "sentences" | "paragraphs"

interface WordStats {
    wordCount: number
    charCount: number
    charCountNoSpaces: number
    sentenceCount: number
    paragraphCount: number
    uniqueWords: number
    longestWord: string
    shortestWord: string
    avgWordLength: number
    characterFrequency: Record<string, number>
    wordFrequency: Record<string, number>
}

export default function WordCounter({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [stats, setStats] = useState<WordStats | null>(null)
    const [selectedMode, setSelectedMode] = useState<CountMode>("all")
    const [status, setStatus] = useState<{
        type: "idle" | "ok" | "error"
        msg: string
    }>({
        type: "idle",
        msg: t.typeOrPaste
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Kelime istatistiklerini hesapla
    const calculateStats = useCallback((text: string): WordStats => {
        // Temiz metin (noktalama işaretlerini ayır)
        const cleanText = text.replace(/[.,!?;:()"'`]/g, ' ')

        // Kelimeler
        const words = splitWords(cleanText.toLowerCase())
        const uniqueWords = new Set(words)

        // Cümleler
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

        // Paragraflar
        const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0)

        // Karakterler (boşluksuz)
        const charNoSpaces = text.replace(/\s/g, '')

        // En uzun ve en kısa kelime
        let longestWord = ""
        let shortestWord = ""

        if (words.length > 0) {
            longestWord = words.reduce((a, b) => a.length >= b.length ? a : b)
            shortestWord = words.reduce((a, b) => a.length <= b.length ? a : b)
        }

        // Ortalama kelime uzunluğu
        const avgWordLength = words.length > 0
            ? words.reduce((sum, w) => sum + w.length, 0) / words.length
            : 0

        // Karakter frekansı
        const charFreq: Record<string, number> = {}
        for (const char of text) {
            if (char.trim()) {
                charFreq[char] = (charFreq[char] || 0) + 1
            }
        }

        // Kelime frekansı
        const wordFreq: Record<string, number> = {}
        for (const word of words) {
            wordFreq[word] = (wordFreq[word] || 0) + 1
        }

        return {
            wordCount: words.length,
            charCount: text.length,
            charCountNoSpaces: charNoSpaces.length,
            sentenceCount: sentences.length,
            paragraphCount: paragraphs.length,
            uniqueWords: uniqueWords.size,
            longestWord,
            shortestWord,
            avgWordLength,
            characterFrequency: charFreq,
            wordFrequency: wordFreq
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
                    msg: format(t.wordsChars, { words: result.wordCount, chars: result.charCount })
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
                msg: format(t.wordsChars, { words: result.wordCount, chars: result.charCount })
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
        const text = format(t.statsReport, { words: stats.wordCount, chars: stats.charCount, noSpaces: stats.charCountNoSpaces, sentences: stats.sentenceCount, paragraphs: stats.paragraphCount, unique: stats.uniqueWords, longest: stats.longestWord, shortest: stats.shortestWord, avg: stats.avgWordLength.toFixed(1) }).trim()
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
                    msg: format(t.wordsChars, { words: result.wordCount, chars: result.charCount })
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
            msg: format(t.wordsChars, { words: result.wordCount, chars: result.charCount })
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
        { label: t.wordTitle, value: stats.wordCount, icon: "📝" },
        { label: t.characterTitle, value: stats.charCount, icon: "🔤" },
        { label: t.charsNoSpaces, value: stats.charCountNoSpaces, icon: "📏" },
        { label: t.sentences, value: stats.sentenceCount, icon: "📄" },
        { label: t.paragraphs, value: stats.paragraphCount, icon: "📑" },
        { label: t.uniqueWords, value: stats.uniqueWords, icon: "⭐" },
    ] : []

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
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {statCards.map((card, index) => (
                            <div key={index} className="bg-card border border-border rounded-xl p-4 text-center">
                                <div className="text-2xl mb-1">{card.icon}</div>
                                <div className="text-2xl font-bold text-foreground">{card.value}</div>
                                <div className="text-xs text-muted-foreground mt-1">{card.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Ek Bilgiler */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground">{t.longestWord}</div>
                            <div className="text-lg font-mono text-warning mt-1 break-all">
                                {stats.longestWord || "-"}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground">{t.shortestWord}</div>
                            <div className="text-lg font-mono text-warning mt-1 break-all">
                                {stats.shortestWord || "-"}
                            </div>
                        </div>
                    </div>

                    <div className="bg-card border border-border rounded-xl p-4">
                        <div className="text-xs text-muted-foreground">{t.avgWordLength}</div>
                        <div className="text-lg font-mono text-success mt-1">
                            {stats.avgWordLength.toFixed(1)}{" "}{t.charWord}
                        </div>
                    </div>

                    {/* Kelime Frekansı */}
                    {Object.keys(stats.wordFrequency).length > 0 && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.wordFrequency}</span>
                                <span className="text-xs text-muted-foreground/80">{Object.keys(stats.wordFrequency).length}{" "}{t.uniqueWordsWord}</span>
                            </CardHeader>
                            <div className="p-4 max-h-48 overflow-auto">
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(stats.wordFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 50)
                                        .map(([word, count]) => (
                                            <span key={word} className="inline-flex items-center gap-1 bg-foreground/5 px-2 py-1 rounded text-xs">
                        <span className="text-foreground/70">{word}</span>
                        <span className="text-warning font-mono">{count}</span>
                      </span>
                                        ))}
                                </div>
                            </div>
                        </Card>
                    )}

                    {/* Karakter Frekansı */}
                    {Object.keys(stats.characterFrequency).length > 0 && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.charFrequency}</span>
                                <span className="text-xs text-muted-foreground/80">{Object.keys(stats.characterFrequency).length}{" "}{t.uniqueCharsWord}</span>
                            </CardHeader>
                            <div className="p-4 max-h-48 overflow-auto">
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 50)
                                        .map(([char, count]) => (
                                            <span key={char} className="inline-flex items-center gap-1 bg-foreground/5 px-2 py-1 rounded text-xs">
                        <span className="text-foreground/70 font-mono">{char}</span>
                        <span className="text-warning font-mono">{count}</span>
                      </span>
                                        ))}
                                </div>
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.wordInfo}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.wordIcon}</span>
                        <br />{t.wordDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.charIcon}</span>
                        <br />{t.charDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.sentenceIcon}</span>
                        <br />{t.sentenceDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}