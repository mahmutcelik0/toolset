"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `https://example.com/search?q=hello world&category=café&tags=[js,react,nextjs]`

const SAMPLE_ENCODED = `https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world%26category%3Dcaf%C3%A9%26tags%3D%5Bjs%2Creact%2Cnextjs%5D`

type Mode = "encode" | "decode"
type EncodingType = "component" | "full"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface UrlToolProps {
    t: Dictionary["components"]["encode"]
    defaultMode?: Mode
}

export default function UrlTool({ defaultMode = "encode", t }: UrlToolProps) {
    const [input, setInput] = useState<string>(defaultMode === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<Mode>(defaultMode)
    const [encodingType, setEncodingType] = useState<EncodingType>("component")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: defaultMode === "encode" ? t.urlEncodeHint : t.urlDecodeHint
    })
    
    const [stats, setStats] = useState<{ inputSize: number; outputSize: number }>({
        inputSize: 0,
        outputSize: 0
    })
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Encode/Decode işlemi
    const processUrl = useCallback((val: string, m: Mode, type: EncodingType) => {
        if (!val.trim()) {
            setOutput("")
            setStats({ inputSize: 0, outputSize: 0 })
            setStatus({
                type: "idle",
                msg: m === "encode" ? t.enterUrl : t.enterEncodedUrl
            })
            return
        }

        try {
            if (m === "encode") {
                let encoded: string
                if (type === "component") {
                    encoded = encodeURIComponent(val)
                } else {
                    encoded = encodeURI(val)
                }
                setOutput(encoded)
                setStats({
                    inputSize: val.length,
                    outputSize: encoded.length
                })
                setStatus({
                    type: "ok",
                    msg: t.urlEncoded,
                    meta: format(t.sizeChange, { from: val.length, to: encoded.length })
                })
            } else {
                let decoded: string
                try {
                    decoded = decodeURIComponent(val)
                } catch {
                    decoded = decodeURI(val)
                }
                setOutput(decoded)
                setStats({
                    inputSize: val.length,
                    outputSize: decoded.length
                })
                setStatus({
                    type: "ok",
                    msg: t.urlDecoded,
                    meta: format(t.sizeChange, { from: val.length, to: decoded.length })
                })
            }
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ inputSize: 0, outputSize: 0 })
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
        debounce.current = setTimeout(() => processUrl(val, mode, encodingType), 300)
    }, [mode, encodingType, processUrl])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: Mode) => {
        setMode(newMode)
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0 })
        setStatus({
            type: "idle",
            msg: newMode === "encode" ? t.urlEncodeHint : t.urlDecodeHint
        })
    }, [t])

    // Encoding type değişikliği
    const onEncodingTypeChange = useCallback((newType: EncodingType) => {
        setEncodingType(newType)
        if (input.trim()) {
            processUrl(input, mode, newType)
        }
    }, [input, mode, processUrl])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const sample = mode === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED
            setInput(sample)
            processUrl(sample, mode, encodingType)
        }
    }, [mode, encodingType, processUrl])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0 })
        setStatus({
            type: "idle",
            msg: mode === "encode" ? t.urlEncodeHint : t.urlDecodeHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        if (mode === "encode") {
            setInput(SAMPLE_TEXT)
            processUrl(SAMPLE_TEXT, mode, encodingType)
        } else {
            setInput(SAMPLE_ENCODED)
            processUrl(SAMPLE_ENCODED, mode, encodingType)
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
        processUrl(output, newMode, encodingType)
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
            processUrl(text, mode, encodingType)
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
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(
                /(%[0-9A-Fa-f]{2})/g,
                (match) => `<span style="color:#fbbf24">${match}</span>`
            )
    }

    // Karakter dönüşüm tablosu
    const getCharMapping = () => {
        const chars = [
            { char: " ", encoded: "%20" },
            { char: "!", encoded: "%21" },
            { char: '"', encoded: "%22" },
            { char: "#", encoded: "%23" },
            { char: "$", encoded: "%24" },
            { char: "%", encoded: "%25" },
            { char: "&", encoded: "%26" },
            { char: "'", encoded: "%27" },
            { char: "(", encoded: "%28" },
            { char: ")", encoded: "%29" },
            { char: "*", encoded: "%2A" },
            { char: "+", encoded: "%2B" },
            { char: ",", encoded: "%2C" },
            { char: "-", encoded: "%2D" },
            { char: ".", encoded: "%2E" },
            { char: "/", encoded: "%2F" },
            { char: ":", encoded: "%3A" },
            { char: ";", encoded: "%3B" },
            { char: "<", encoded: "%3C" },
            { char: "=", encoded: "%3D" },
            { char: ">", encoded: "%3E" },
            { char: "?", encoded: "%3F" },
            { char: "@", encoded: "%40" },
            { char: "[", encoded: "%5B" },
            { char: "\\", encoded: "%5C" },
            { char: "]", encoded: "%5D" },
            { char: "^", encoded: "%5E" },
            { char: "_", encoded: "%5F" },
            { char: "`", encoded: "%60" },
            { char: "{", encoded: "%7B" },
            { char: "|", encoded: "%7C" },
            { char: "}", encoded: "%7D" },
            { char: "~", encoded: "%7E" },
        ]
        return chars
    }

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
                <Button variant={encodingType === "component" ? "secondary" : "outline"} size="xs"
                    onClick={() => onEncodingTypeChange("component")}
                    className="component"
                >
                    {t.component}
                </Button>
                <Button variant={encodingType === "full" ? "secondary" : "outline"} size="xs"
                    onClick={() => onEncodingTypeChange("full")}
                    className="full"
                >
                    {t.fullUrl}
                </Button>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processUrl(input, mode, encodingType)}
                    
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
              {mode === "encode" ? t.urlOrText : t.encodedUrl}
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
                        placeholder={mode === "encode" ? t.enterUrlPlaceholder : t.enterEncodedUrlPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? t.encodedUrl : t.urlOrText}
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

            {/* Character Reference Table */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.urlReference}</span>
                </div>
                <div className="p-4 overflow-x-auto">
                    <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1 text-xs">
                        {getCharMapping().map(({ char, encoded }) => (
                            <div key={char} className="flex flex-col items-center p-2 bg-foreground/5 rounded-lg">
                <span className="text-muted-foreground text-[10px]">
                  {char === " " ? t.space : `'${char}'`}
                </span>
                                <span className="text-warning font-mono text-[10px] break-all">{encoded}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="px-4 py-2 border-t border-border text-xs text-muted-foreground/80">
                    <span className="text-muted-foreground">encodeURIComponent:</span>{" "}{t.componentRule}
                    <br />
                    <span className="text-muted-foreground">encodeURI:</span>{" "}{t.fullRule}
                </div>
            </Card>

        </div>
    )
}