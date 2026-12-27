"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { escapeJsonString, unescapeJsonString } from "@/lib/escape"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `{
  "message": "Hello \\"World\\"!",
  "path": "C:\\\\Users\\\\Documents\\\\file.json",
  "multiline": "Line 1\\nLine 2\\nLine 3",
  "unicode": "\\u00E7 \\u015F \\u011F"
}`

type Mode = "escape" | "unescape"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function JsonEscape({ t }: { t: Dictionary["components"]["json"] }) {
    const [input, setInput] = useState<string>(SAMPLE)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<Mode>("escape")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.escapeHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Escape/Unescape işlemi
    const processEscape = useCallback((val: string, m: Mode) => {
        if (!val.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.pasteJson
            })
            return
        }

        try {
            if (m === "escape") {
                // JSON'u escape et - önce parse et sonra stringify yap
                const escaped = escapeJsonString(val)
                setOutput(escaped)
                setStatus({
                    type: "ok",
                    msg: t.escaped,
                    meta: format(t.chars, { count: escaped.length })
                })
            } else {
                // JSON'u unescape et - önce parse et (JSON otomatik olarak unescape yapar)
                const unescaped = unescapeJsonString(val)
                setOutput(unescaped)
                setStatus({
                    type: "ok",
                    msg: t.unescaped,
                    meta: format(t.chars, { count: unescaped.length })
                })
            }
        } catch (e) {
            const error = e as Error
            setOutput("")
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
        debounce.current = setTimeout(() => processEscape(val, mode), 300)
    }, [mode, processEscape])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: Mode) => {
        setMode(newMode)
        // Mod değişince çıktı yeni girdi olur
        const next = output || input
        setInput(next)
        processEscape(next, newMode)
    }, [input, output, processEscape])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            processEscape(SAMPLE, mode)
        }
    }, [mode, processEscape])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: t.pasteJson
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE)
        processEscape(SAMPLE, mode)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        const text = document.getElementById("escape-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToCopy)
            return
        }
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // İndir
    const downloadOutput = () => {
        const text = document.getElementById("escape-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToDownload)
            return
        }
        const a = document.createElement("a")
        const ext = mode === "escape" ? ".txt" : ".json"
        a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }))
        a.download = `output${ext}`
        a.click()
        showToast(t.downloading)
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            processEscape(text, mode)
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
                /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:])/g,
                (m: string) => {
                    if (/^"/.test(m)) return `<span style="color:#a8d8a8">${m}</span>`
                    if (/true|false/.test(m)) return `<span style="color:#c9a0dc">${m}</span>`
                    if (/null/.test(m)) return `<span style="color:#ff8c69">${m}</span>`
                    if (/[{}[\]]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
                    if (/[,:]/.test(m)) return `<span style="color:#8890a8">${m}</span>`
                    return `<span style="color:#ffb347">${m}</span>`
                }
            )
    }

    return (
        <div className="space-y-4">
            {/* Mode selector */}
            <div className="flex gap-2">
                <Button variant={mode === "escape" ? "default" : "outline"}
                    onClick={() => onModeChange("escape")}
                    className="escape"
                >
                    {t.escapeButton}{" "}</Button>
                <Button variant={mode === "unescape" ? "default" : "outline"}
                    onClick={() => onModeChange("unescape")}
                    className="unescape"
                >
                    {t.unescapeButton}{" "}</Button>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processEscape(input, mode)}
                    
                >
                    {mode === "escape" ? t.escapeTitle : t.unescapeTitle}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}{" "}</Button>
                <Button variant="outline"
                    onClick={doLoadSample}
                    
                >
                    {t.sample}{" "}</Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={handlePaste}
                                
                            >
                                {t.paste}{" "}</Button>
                        </div>
                    </CardHeader>
                    <Textarea
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder='{ "key": "value" }'
                        spellCheck={false}
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "escape" ? t.escapedTitle : t.unescapedTitle}
            </span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}{" "}</Button>
                            <Button variant="outline" size="xs"
                                onClick={downloadOutput}
                                
                            >
                                {t.download}{" "}</Button>
                        </div>
                    </CardHeader>
                    <div
                        id="escape-output"
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
                        dangerouslySetInnerHTML={{ __html: highlightOutput(output) }}
                    />
                </Card>
            </div>

        </div>
    )
}