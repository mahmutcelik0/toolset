"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `<html>
  <head>
    <title>Hello World</title>
  </head>
  <body>
    <h1>Heading</h1>
    <p>This is a <strong>test</strong> text.</p>
    <a href="https://example.com?q=hello&cat=1">Link</a>
    <script>alert("Hello!");</script>
  </body>
</html>`

const SAMPLE_ENCODED = `&lt;html&gt;
  &lt;head&gt;
    &lt;title&gt;Hello World&lt;/title&gt;
  &lt;/head&gt;
  &lt;body&gt;
    &lt;h1&gt;Heading&lt;/h1&gt;
    &lt;p&gt;This is a &lt;strong&gt;test&lt;/strong&gt; text.&lt;/p&gt;
    &lt;a href=&quot;https://example.com?q=hello&amp;cat=1&quot;&gt;Link&lt;/a&gt;
    &lt;script&gt;alert(&quot;Hello!&quot;);&lt;/script&gt;
  &lt;/body&gt;
&lt;/html&gt;`

type Mode = "encode" | "decode"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface HtmlToolProps {
    t: Dictionary["components"]["encode"]
    defaultMode?: Mode
}

// HTML karakter eşleştirme tablosu
const htmlEntities: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
    '©': '&copy;',
    '®': '&reg;',
    '™': '&trade;',
    '€': '&euro;',
    '£': '&pound;',
    '¥': '&yen;',
    '§': '&sect;',
    '±': '&plusmn;',
    '×': '&times;',
    '÷': '&divide;',
    '·': '&middot;',
    '¬': '&not;',
    '¢': '&cent;',
}

// Reverse mapping
export default function HtmlTool({ defaultMode = "encode", t }: HtmlToolProps) {
    const [input, setInput] = useState<string>(defaultMode === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<Mode>(defaultMode)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: defaultMode === "encode" ? t.htmlEncodeHint : t.htmlDecodeHint
    })
    
    const [stats, setStats] = useState<{ inputSize: number; outputSize: number }>({
        inputSize: 0,
        outputSize: 0
    })
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // HTML Encode işlemi
    const encodeHtml = (str: string): string => {
        return str.replace(/[&<>"'`©®™€£¥§±×÷·¬¢]/g, (char) => {
            return htmlEntities[char] || char
        })
    }

    // HTML Decode işlemi
    const decodeHtml = (str: string): string => {
        // <textarea> içeriği kod çalıştırmaz; yalnızca tek bir entity verilir
        const decoder = document.createElement("textarea")
        return str.replace(/&(#[0-9]+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]*);/g, (entity) => {
            decoder.innerHTML = entity
            return decoder.value
        })
    }

    // Encode/Decode işlemi
    const processHtml = useCallback((val: string, m: Mode) => {
        if (!val.trim()) {
            setOutput("")
            setStats({ inputSize: 0, outputSize: 0 })
            setStatus({
                type: "idle",
                msg: m === "encode" ? t.enterHtml : t.enterEncodedHtml
            })
            return
        }

        try {
            if (m === "encode") {
                const encoded = encodeHtml(val)
                setOutput(encoded)
                setStats({
                    inputSize: val.length,
                    outputSize: encoded.length
                })
                setStatus({
                    type: "ok",
                    msg: t.htmlEncoded,
                    meta: format(t.sizeChange, { from: val.length, to: encoded.length })
                })
            } else {
                const decoded = decodeHtml(val)
                setOutput(decoded)
                setStats({
                    inputSize: val.length,
                    outputSize: decoded.length
                })
                setStatus({
                    type: "ok",
                    msg: t.htmlDecoded,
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
        debounce.current = setTimeout(() => processHtml(val, mode), 300)
    }, [mode, processHtml])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: Mode) => {
        setMode(newMode)
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0 })
        setStatus({
            type: "idle",
            msg: newMode === "encode" ? t.htmlEncodeHint : t.htmlDecodeHint
        })
    }, [t])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const sample = mode === "encode" ? SAMPLE_TEXT : SAMPLE_ENCODED
            setInput(sample)
            processHtml(sample, mode)
        }
    }, [mode, processHtml])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ inputSize: 0, outputSize: 0 })
        setStatus({
            type: "idle",
            msg: mode === "encode" ? t.htmlEncodeHint : t.htmlDecodeHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        if (mode === "encode") {
            setInput(SAMPLE_TEXT)
            processHtml(SAMPLE_TEXT, mode)
        } else {
            setInput(SAMPLE_ENCODED)
            processHtml(SAMPLE_ENCODED, mode)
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
        processHtml(output, newMode)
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
            processHtml(text, mode)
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
                /(&[a-zA-Z0-9#]+;)/g,
                (match) => `<span style="color:#fbbf24">${match}</span>`
            )
    }

    // Karakter dönüşüm tablosu
    const getCharMapping = () => {
        const chars = [
            { char: "&", encoded: "&amp;" },
            { char: "<", encoded: "&lt;" },
            { char: ">", encoded: "&gt;" },
            { char: '"', encoded: "&quot;" },
            { char: "'", encoded: "&#39;" },
            { char: "`", encoded: "&#96;" },
            { char: "©", encoded: "&copy;" },
            { char: "®", encoded: "&reg;" },
            { char: "™", encoded: "&trade;" },
            { char: "€", encoded: "&euro;" },
            { char: "£", encoded: "&pound;" },
            { char: "¥", encoded: "&yen;" },
            { char: "§", encoded: "&sect;" },
            { char: "±", encoded: "&plusmn;" },
            { char: "×", encoded: "&times;" },
            { char: "÷", encoded: "&divide;" },
            { char: "·", encoded: "&middot;" },
            { char: "¬", encoded: "&not;" },
            { char: "¢", encoded: "&cent;" },
        ]
        return chars
    }

    return (
        <div className="space-y-4">
            {/* Mode selector */}
            <div className="flex gap-2">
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
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processHtml(input, mode)}
                    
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
              {mode === "encode" ? "HTML" : t.encodedHtml}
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
                        placeholder={mode === "encode" ? t.enterHtmlPlaceholder : t.enterEncodedHtmlPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "encode" ? t.encodedHtml : "HTML"}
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
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.entityReference}</span>
                </div>
                <div className="p-4 overflow-x-auto">
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1 text-xs">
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
                    <span className="text-muted-foreground">{t.note}</span>{" "}{t.xssNote}
                    <br />
                    <span className="text-muted-foreground">{t.commonUses}</span>{" "}{t.alwaysEncoded}
                </div>
            </Card>

        </div>
    )
}