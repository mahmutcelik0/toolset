"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `John Smith
Email: john@example.com
Phone: +1 555 123 45 67
Web: https://www.example.com
Date: 2026-06-27
IP: 192.168.1.1`

const SAMPLE_PATTERN = `(\\d{4})-(\\d{2})-(\\d{2})`
const SAMPLE_REPLACEMENT = `$3.$2.$1`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface MatchInfo {
    value: string
    index: number
    replacement: string
}

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

export default function RegexReplaceTester({ t }: { t: Dictionary["components"]["regex"] }) {
    const [pattern, setPattern] = useState<string>(SAMPLE_PATTERN)
    const [replacement, setReplacement] = useState<string>(SAMPLE_REPLACEMENT)
    const [text, setText] = useState<string>(SAMPLE_TEXT)
    const [flags, setFlags] = useState<string>("g")
    const [result, setResult] = useState<string>("")
    const [matches, setMatches] = useState<MatchInfo[]>([])
    const [matchCount, setMatchCount] = useState<number>(0)
    const [isValid, setIsValid] = useState<boolean>(true)
    const [status, setStatus] = useState<Status>({
        type: "ok",
        msg: t.regexValid,
        meta: t.zeroMatches
    })
    
    const [highlightedText, setHighlightedText] = useState<string>("")
    const [highlightedResult, setHighlightedResult] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Replace işlemi
    const processReplace = useCallback((pat: string, rep: string, txt: string, fl: string) => {
        if (!pat.trim() || !txt.trim()) {
            setResult(txt)
            setMatches([])
            setMatchCount(0)
            setIsValid(true)
            setHighlightedText(escapeText(txt))
            setHighlightedResult(escapeText(txt))
            setStatus({
                type: "idle",
                msg: t.enterPatternText
            })
            return
        }

        try {
            let flagStr = fl || "g"
            const regex = new RegExp(pat, flagStr)

            // Eşleşmeleri bul
            const matchList: MatchInfo[] = []
            let match: RegExpExecArray | null
            const tempRegex = new RegExp(pat, flagStr.includes('g') ? flagStr : flagStr + 'g')

            while ((match = tempRegex.exec(txt)) !== null) {
                if (match[0] === "") tempRegex.lastIndex++
                let replacementText = rep
                // $1, $2, $3 gibi grup referanslarını değiştir
                if (match.length > 1) {
                    for (let i = 1; i < match.length; i++) {
                        replacementText = replacementText.replace(new RegExp(`\\$${i}`, 'g'), match[i] || '')
                    }
                }
                // $& tüm eşleşme için
                replacementText = replacementText.replace(/\$&/g, match[0])

                matchList.push({
                    value: match[0],
                    index: match.index,
                    replacement: replacementText
                })
            }

            // Replace işlemini gerçekleştir
            const resultText = txt.replace(regex, rep)
            setResult(resultText)
            setMatches(matchList)
            setMatchCount(matchList.length)
            setIsValid(true)

            // Highlight metinler
            const highlighted = highlightMatches(txt, regex)
            setHighlightedText(highlighted)

            const highlightedResultText = highlightResult(resultText, matchList)
            setHighlightedResult(highlightedResultText)

            setStatus({
                type: "ok",
                msg: t.regexValid,
                meta: format(t.matchCountMeta, { count: matchList.length })
            })
        } catch (e) {
            const error = e as Error
            setMatches([])
            setMatchCount(0)
            setIsValid(false)
            setResult(txt)
            setHighlightedText(escapeText(txt))
            setHighlightedResult(escapeText(txt))
            setStatus({
                type: "error",
                msg: format(t.invalidRegex, { error: error.message })
            })
        }
    }, [t])

    // Metin highlight et (eşleşmeleri göster)
    const highlightMatches = (txt: string, regex: RegExp): string => {
        if (!txt) return ""

        const escaped = txt
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")

        try {
            const parts: string[] = []
            let lastIndex = 0
            let match: RegExpExecArray | null

            const flags = regex.flags.includes('g') ? regex.flags : regex.flags + 'g'
            const globalRegex = new RegExp(regex.source, flags)

            while ((match = globalRegex.exec(txt)) !== null) {
                if (match[0] === "") globalRegex.lastIndex++
                const start = match.index
                const end = start + match[0].length

                if (start > lastIndex) {
                    parts.push(escaped.substring(lastIndex, start))
                }

                const matchedText = escaped.substring(start, end)
                parts.push(`<span class="bg-warning/30 text-warning px-0.5 rounded">${matchedText}</span>`)

                lastIndex = end
            }

            if (lastIndex < escaped.length) {
                parts.push(escaped.substring(lastIndex))
            }

            return parts.join('')
        } catch {
            return escaped
        }
    }

    // Sonuç highlight et (değişen yerleri göster)
    const highlightResult = (txt: string, matchList: MatchInfo[]): string => {
        if (!txt || matchList.length === 0) return escapeText(txt)

        const escaped = txt
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")

        try {
            let result = escaped
            // Tersten sırala ki index'ler bozulmasın
            const sortedMatches = [...matchList].sort((a, b) => b.index - a.index)

            for (const match of sortedMatches) {
                const originalText = match.value
                const replacementText = match.replacement

                // Original text'i bul ve replace et
                const escapedOriginal = originalText
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")

                const escapedReplacement = replacementText
                    .replace(/&/g, "&amp;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;")

                // Sadece ilk bulunanı değiştir (index bazlı)
                const regex = new RegExp(escapedOriginal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
                let count = 0
                result = result.replace(regex, (match) => {
                    count++
                    if (count === 1) {
                        return `<span class="bg-success/30 text-success px-0.5 rounded">${escapedReplacement}</span>`
                    }
                    return match
                })
            }

            return result
        } catch {
            return escaped
        }
    }

    // Pattern değişikliği
    const onPatternChange = useCallback((val: string) => {
        setPattern(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processReplace(val, replacement, text, flags), 300)
    }, [replacement, text, flags, processReplace])

    // Replacement değişikliği
    const onReplacementChange = useCallback((val: string) => {
        setReplacement(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processReplace(pattern, val, text, flags), 300)
    }, [pattern, text, flags, processReplace])

    // Text değişikliği
    const onTextChange = useCallback((val: string) => {
        setText(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processReplace(pattern, replacement, val, flags), 300)
    }, [pattern, replacement, flags, processReplace])

    // Flags değişikliği
    const onFlagChange = useCallback((flag: string) => {
        let newFlags = flags
        if (newFlags.includes(flag)) {
            newFlags = newFlags.replace(flag, '')
        } else {
            newFlags += flag
        }
        setFlags(newFlags)
        processReplace(pattern, replacement, text, newFlags)
    }, [pattern, replacement, text, flags, processReplace])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            processReplace(SAMPLE_PATTERN, SAMPLE_REPLACEMENT, SAMPLE_TEXT, flags)
        }
    }, [flags, processReplace])

    // Temizle
    const doClear = () => {
        setPattern("")
        setReplacement("")
        setText("")
        setResult("")
        setMatches([])
        setMatchCount(0)
        setHighlightedText("")
        setHighlightedResult("")
        setStatus({
            type: "idle",
            msg: t.enterPatternText
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setPattern(SAMPLE_PATTERN)
        setReplacement(SAMPLE_REPLACEMENT)
        setText(SAMPLE_TEXT)
        processReplace(SAMPLE_PATTERN, SAMPLE_REPLACEMENT, SAMPLE_TEXT, flags)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!result) {
            showToast(t.noResult)
            return
        }
        navigator.clipboard.writeText(result).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePasteText = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setText(text)
            processReplace(pattern, replacement, text, flags)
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

    // Flag butonları
    const flagButtons = [
        { key: 'g', label: t.flagGlobal },
        { key: 'i', label: t.flagIgnoreCase },
        { key: 'm', label: t.flagMultiline },
        { key: 's', label: t.flagDotAll },
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processReplace(pattern, replacement, text, flags)}
                    
                >
                    {t.replace}
                </Button>
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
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
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-2">
                {flagButtons.map(({ key, label }) => (
                    <Button variant={flags.includes(key) ? "secondary" : "outline"} size="xs"
                        key={key}
                        onClick={() => onFlagChange(key)}
                        
                    >
                        {label} ({key})
                    </Button>
                ))}
                <span className="text-xs text-muted-foreground/80 ml-2 self-center">{t.flagsLabel}{" "}{flags || t.noFlags}</span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Pattern & Replacement */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.patternLabel}</span>
                        <span className="text-xs text-muted-foreground/80">/{pattern}/{flags}</span>
                    </CardHeader>
                    <Input
                        type="text"
                        value={pattern}
                        onChange={(e) => onPatternChange(e.target.value)}
                        placeholder="/[a-z]+/g"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.replacement}</span>
                        <span className="text-xs text-muted-foreground/80">$1, $&, $`...</span>
                    </CardHeader>
                    <Input
                        type="text"
                        value={replacement}
                        onChange={(e) => onReplacementChange(e.target.value)}
                        placeholder={t.replacement}
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Text Input */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.text}</span>
                    <Button variant="outline" size="xs"
                        onClick={handlePasteText}
                        
                    >
                        {t.paste}
                    </Button>
                </CardHeader>
                <Textarea
                    value={text}
                    onChange={(e) => onTextChange(e.target.value)}
                    placeholder={t.pasteHere}
                    spellCheck={false}
                    className="w-full min-h-48 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Results */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Highlighted Original */}
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.originalMatches}</span>
                        <span className="text-xs text-muted-foreground/80">{matchCount}{" "}{t.matchWord}</span>
                    </CardHeader>
                    <div
                        className="min-h-32 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all"
                        dangerouslySetInnerHTML={{ __html: highlightedText || escapeText(text) || t.noMatches }}
                    />
                </Card>

                {/* Highlighted Result */}
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.resultChanges}</span>
                        <Button variant="outline" size="xs"
                            onClick={copyResult}
                            
                        >
                            {t.copy}
                        </Button>
                    </CardHeader>
                    <div
                        className="min-h-32 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-all"
                        dangerouslySetInnerHTML={{ __html: highlightedResult || escapeText(result) || t.emptyResult }}
                    />
                </Card>
            </div>

            {/* Match Details */}
            {matches.length > 0 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.matchDetails}</span>
                        <span className="text-xs text-muted-foreground/80">{matchCount}{" "}{t.matchWord}</span>
                    </CardHeader>
                    <div className="p-4 max-h-48 overflow-auto space-y-1">
                        {matches.map((match, i) => (
                            <div key={i} className="text-sm font-mono text-foreground/80 flex items-start gap-2">
                                <span className="text-muted-foreground/80 text-xs min-w-8">#{i + 1}</span>
                                <span className="text-warning break-all">{match.value}</span>
                                <span className="text-muted-foreground/80 text-xs ml-2">→</span>
                                <span className="text-success break-all">{match.replacement}</span>
                                <span className="text-muted-foreground/80 text-xs ml-auto">{t.matchIndex}: {match.index}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Cheatsheet */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.replaceTokens}</span>
                </div>
                <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">{t.tokenAll}</div>
                    <div className="text-muted-foreground">{t.tokenBefore}</div>
                    <div className="text-muted-foreground">{t.tokenAfter}</div>
                    <div className="text-muted-foreground">{t.token1}</div>
                    <div className="text-muted-foreground">{t.token2}</div>
                    <div className="text-muted-foreground">{t.tokenN}</div>
                </div>
            </Card>

        </div>
    )
}