"use client"

import { format as fill } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `Hello World! 🌍
Café déjà vu 🚀
日本語 こんにちは
中文 你好
한국어 안녕하세요
Emoji: 😊 🎉 ❤️ 🔥 💻`

const SAMPLE_UNICODE = `Hello World! \\ud83c\\udf0d
Caf\\u00e9 d\\u00e9j\\u00e0 vu \\ud83d\\ude80
\\u65e5\\u672c\\u8a9e \\u3053\\u3093\\u306b\\u3061\\u306f
\\u4e2d\\u6587 \\u4f60\\u597d
\\ud55c\\uad6d\\uc5b4 \\uc548\\ub155\\ud558\\uc138\\uc694
Emoji: \\ud83d\\ude0a \\ud83c\\udf89 \\u2764\\ufe0f \\ud83d\\udd25 \\ud83d\\udcbb`

type Mode = "encode" | "decode"
type Format = "unicode" | "hex" | "decimal" | "html"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface UnicodeToolProps {
    t: Dictionary["components"]["encode"]
    defaultMode?: Mode
}

export default function UnicodeTool({ defaultMode = "encode", t }: UnicodeToolProps) {
    const [input, setInput] = useState<string>(defaultMode === "encode" ? SAMPLE_TEXT : SAMPLE_UNICODE)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<Mode>(defaultMode)
    const [format, setFormat] = useState<Format>("unicode")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: defaultMode === "encode" ? t.textEncodeHint : t.unicodeDecodeHint
    })
    
    const [stats, setStats] = useState<{ inputSize: number; outputSize: number; charCount: number }>({
        inputSize: 0,
        outputSize: 0,
        charCount: 0
    })
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Unicode Encode işlemi
    const encodeUnicode = (str: string, fmt: Format): string => {
        const chars = [...str]
        return chars.map(char => {
            const code = char.codePointAt(0) || 0

            if (fmt === "unicode") {
                // \uXXXX formatı (4 digit)
                if (code <= 0xFFFF) {
                    return `\\u${code.toString(16).padStart(4, '0')}`
                } else {
                    // Surrogate pair for emoji
                    const high = Math.floor((code - 0x10000) / 0x400) + 0xD800
                    const low = ((code - 0x10000) % 0x400) + 0xDC00
                    return `\\u${high.toString(16).padStart(4, '0')}\\u${low.toString(16).padStart(4, '0')}`
                }
            } else if (fmt === "hex") {
                return `U+${code.toString(16).toUpperCase().padStart(4, '0')}`
            } else if (fmt === "decimal") {
                return `&#${code};`
            } else if (fmt === "html") {
                if (code <= 0xFFFF) {
                    return `&#x${code.toString(16)};`
                } else {
                    return `&#x${code.toString(16)};`
                }
            }
            return char
        }).join('')
    }

    // Unicode Decode işlemi
    const decodeUnicode = (str: string): string => {
        // \uXXXX formatı
        let decoded = str.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => {
            return String.fromCharCode(parseInt(hex, 16))
        })

        // \UXXXXXXXX formatı (8 digit)
        decoded = decoded.replace(/\\U([0-9a-fA-F]{8})/g, (_, hex) => {
            const code = parseInt(hex, 16)
            return String.fromCodePoint(code)
        })

        // U+XXXX formatı
        decoded = decoded.replace(/U\+([0-9a-fA-F]{4,6})/g, (_, hex) => {
            const code = parseInt(hex, 16)
            return String.fromCodePoint(code)
        })

        // &#XXXX; (decimal) formatı
        decoded = decoded.replace(/&#([0-9]+);/g, (_, dec) => {
            return String.fromCodePoint(parseInt(dec, 10))
        })

        // &#xXXXX; (hex) formatı
        decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
            return String.fromCodePoint(parseInt(hex, 16))
        })

        return decoded
    }

    // Encode/Decode işlemi
    const processUnicode = useCallback((val: string, m: Mode, fmt: Format) => {
        if (!val.trim()) {
            setOutput("")
            setStats({ inputSize: 0, outputSize: 0, charCount: 0 })
            setStatus({
                type: "idle",
                msg: m === "encode" ? t.enterText : t.enterUnicode
            })
            return
        }

        try {
            if (m === "encode") {
                const encoded = encodeUnicode(val, fmt)
                setOutput(encoded)
                const charCount = [...val].length
                setStats({
                    inputSize: val.length,
                    outputSize: encoded.length,
                    charCount
                })
                setStatus({
                    type: "ok",
                    msg: t.unicodeEncoded,
                    meta: fill(t.sizeChange, { from: charCount, to: encoded.length })
                })
            } else {
                const decoded = decodeUnicode(val)
                setOutput(decoded)
                const charCount = [...decoded].length
                setStats({
                    inputSize: val.length,
                    outputSize: decoded.length,
                    charCount
                })
                setStatus({
                    type: "ok",
                    msg: t.unicodeDecoded,
                    meta: fill(t.sizeChange, { from: charCount, to: decoded.length })
                })
            }
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ inputSize: 0, outputSize: 0, charCount: 0 })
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
        debounce.current = setTimeout(() => processUnicode(val, mode, format), 300)
    }, [mode, format, processUnicode])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: Mode) => {
        setMode(newMode)
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0, charCount: 0 })
        setStatus({
            type: "idle",
            msg: newMode === "encode" ? t.textEncodeHint : t.unicodeDecodeHint
        })
    }, [t])

    // Format değişikliği
    const onFormatChange = useCallback((newFormat: Format) => {
        setFormat(newFormat)
        if (input.trim()) {
            processUnicode(input, mode, newFormat)
        }
    }, [input, mode, processUnicode])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const sample = mode === "encode" ? SAMPLE_TEXT : SAMPLE_UNICODE
            setInput(sample)
            processUnicode(sample, mode, format)
        }
    }, [mode, format, processUnicode])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0, charCount: 0 })
        setStatus({
            type: "idle",
            msg: mode === "encode" ? t.textEncodeHint : t.unicodeDecodeHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        if (mode === "encode") {
            setInput(SAMPLE_TEXT)
            processUnicode(SAMPLE_TEXT, mode, format)
        } else {
            setInput(SAMPLE_UNICODE)
            processUnicode(SAMPLE_UNICODE, mode, format)
        }
    }

    // Yer değiştir
    const doSwap = () => {
        if (!output) {
            showToast(t.nothingToSwap)
            return
        }
        const temp = input
        setInput(output)
        setOutput(temp)
        const newMode = mode === "encode" ? "decode" : "encode"
        setMode(newMode)
        processUnicode(output, newMode, format)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast(t.nothingToCopy)
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            processUnicode(text, mode, format)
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

    // Output'u highlight et
    const highlightOutput = (text: string) => {
        if (!text) return ""
        let highlighted = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")

        // Unicode formatlarını vurgula
        highlighted = highlighted.replace(
            /(\\u[0-9a-fA-F]{4})/g,
            (match) => `<span style="color:#fbbf24">${match}</span>`
        )
        highlighted = highlighted.replace(
            /(U\+[0-9a-fA-F]{4,6})/g,
            (match) => `<span style="color:#60a5fa">${match}</span>`
        )
        highlighted = highlighted.replace(
            /(&#x[0-9a-fA-F]+;)/g,
            (match) => `<span style="color:#a78bfa">${match}</span>`
        )
        highlighted = highlighted.replace(
            /(&#[0-9]+;)/g,
            (match) => `<span style="color:#34d399">${match}</span>`
        )

        return highlighted
    }

    // Format seçenekleri
    const formatOptions: { value: Format; label: string }[] = [
        { value: "unicode", label: "\\uXXXX" },
        { value: "hex", label: "U+XXXX" },
        { value: "decimal", label: "&#XXXX;" },
        { value: "html", label: "&#xXXXX;" },
    ]

    return (
        <div className="space-y-4">
            {/* Mode selector */}
            <div className="flex flex-wrap gap-2">
                <Button variant={mode === "encode" ? "default" : "outline"}
                    onClick={() => onModeChange("encode")}
                    className="encode"
                >
                    {t.encodeButton}
                </Button>
                <Button variant={mode === "decode" ? "default" : "outline"}
                    onClick={() => onModeChange("decode")}
                    className="decode"
                >
                    {t.decodeButton}
                </Button>
                <div className="w-px h-8 bg-foreground/10 mx-1" />
                <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{t.formatLabel}</span>
                    {formatOptions.map(({ value, label }) => (
                        <Button variant={format === value ? "secondary" : "outline"} size="xs"
                            key={value}
                            onClick={() => onFormatChange(value)}
                            className="font-mono"
                        >
                            {label}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processUnicode(input, mode, format)}
                    
                >
                    {mode === "encode" ? t.encode : t.decode}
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
            {stats.inputSize > 0 && stats.outputSize > 0 && (
                <div className="flex gap-4 text-xs font-mono bg-card p-3 rounded-lg border border-border">
                    <span className="text-muted-foreground">{t.charactersLabel}{" "}<span className="text-foreground">{stats.charCount}</span></span>
                    <span className="text-muted-foreground">{t.inputLabel}{" "}<span className="text-foreground">{stats.inputSize}{" "}{t.charsUnit}</span></span>
                    <span className="text-muted-foreground">{t.outputLabel}{" "}<span className="text-foreground">{stats.outputSize}{" "}{t.charsUnit}</span></span>
                    {mode === "encode" && stats.outputSize > stats.inputSize && (
                        <span className="text-warning">
              +{stats.outputSize - stats.inputSize}{" "}{t.charsUnit}
            </span>
                    )}
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? t.text : "Unicode"}
            </span>
                        <Button variant="outline" size="xs"
                            onClick={handlePaste}
                            
                        >
                            {t.paste}
                        </Button>
                    </CardHeader>
                    <Textarea
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder={mode === "encode" ? t.enterTextPlaceholder : t.enterUnicodePlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? "Unicode" : t.text}
            </span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre-wrap break-all select-text"
                        dangerouslySetInnerHTML={{ __html: highlightOutput(output) }}
                    />
                </Card>
            </div>

            {/* Unicode Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.unicodeInfo}</span>
                </div>
                <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div className="text-muted-foreground">{t.unicodeCovers}</div>
                    <div className="text-muted-foreground">{t.unicodeEmoji}</div>
                    <div className="text-muted-foreground">🔤 UTF-8, UTF-16, UTF-32</div>
                    <div className="text-muted-foreground">{t.unicodeBytes}</div>
                </div>
            </Card>

        </div>
    )
}