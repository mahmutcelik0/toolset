"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import * as yaml from "js-yaml"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": true,
    "roles": ["admin", "editor"],
    "address": {
      "city": "London",
      "zip": "34000"
    }
  },
  "total": 42,
  "timestamp": null
}`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function JsonToYaml({ t }: { t: Dictionary["components"]["json"] }) {
    const [input, setInput] = useState<string>(SAMPLE)
    const [output, setOutput] = useState<string>("")
    const [indent, setIndent] = useState<number>(2)
    const [lineWidth, setLineWidth] = useState<number>(120)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.jsonHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // JSON to YAML dönüşümü
    const convert = useCallback((val: string, ind: number, width: number) => {
        if (!val.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.pasteJson
            })
            return
        }

        try {
            const parsed = JSON.parse(val)
            const yamlStr = yaml.dump(parsed, {
                indent: ind,
                lineWidth: width,
                noRefs: true,
                sortKeys: false,
                flowLevel: -1
            })
            setOutput(yamlStr)
            setStatus({
                type: "ok",
                msg: t.jsonToYaml,
                meta: format(t.charsLines, { count: yamlStr.length, lines: yamlStr.split('\n').length })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: format(t.invalidJsonError, { error: error.message })
            })
        }
    }, [t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => convert(val, indent, lineWidth), 300)
    }, [indent, lineWidth, convert])

    // Ayarlar değişikliği
    const onIndentChange = useCallback((val: number) => {
        setIndent(val)
        convert(input, val, lineWidth)
    }, [input, lineWidth, convert])

    const onLineWidthChange = useCallback((val: number) => {
        setLineWidth(val)
        convert(input, indent, val)
    }, [input, indent, convert])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convert(SAMPLE, indent, lineWidth)
        }
    }, [indent, lineWidth, convert])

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
        convert(SAMPLE, indent, lineWidth)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        const text = document.getElementById("yaml-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToCopy)
            return
        }
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // İndir
    const downloadOutput = () => {
        const text = document.getElementById("yaml-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToDownload)
            return
        }
        const a = document.createElement("a")
        a.href = URL.createObjectURL(new Blob([text], { type: "text/yaml" }))
        a.download = "output.yaml"
        a.click()
        showToast(t.downloading)
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            convert(text, indent, lineWidth)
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

    // YAML output'u highlight et (basit highlight)
    const highlightYaml = (text: string) => {
        if (!text) return ""
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(
                /^(\s*)([a-zA-Z_][a-zA-Z0-9_\-]*)(:)/gm,
                (_, spaces, key, colon) => {
                    return `${spaces}<span style="color:#7cb9e8">${key}</span>${colon}`
                }
            )
            .replace(
                /:\s+("[^"]*"|'[^']*')/g,
                (_, value) => `: <span style="color:#a8d8a8">${value}</span>`
            )
            .replace(
                /:\s+(true|false)/g,
                (_, value) => `: <span style="color:#c9a0dc">${value}</span>`
            )
            .replace(
                /:\s+(null|~)/g,
                (_, value) => `: <span style="color:#ff8c69">${value}</span>`
            )
            .replace(
                /:\s+(\d+)/g,
                (_, value) => `: <span style="color:#ffb347">${value}</span>`
            )
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => convert(input, indent, lineWidth)}
                    
                >
                    {t.convert}{" "}</Button>
                <div className="w-px h-5 bg-foreground/10" />
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.indent}</label>
                    <NativeSelect
                        value={indent}
                        onChange={(e) => onIndentChange(parseInt(e.target.value))}
                        
                    >
                        <NativeSelectOption value={2}>{t.spaces2}</NativeSelectOption>
                        <NativeSelectOption value={4}>{t.spaces4}</NativeSelectOption>
                    </NativeSelect>
                </div>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.lineWidth}</label>
                    <NativeSelect
                        value={lineWidth}
                        onChange={(e) => onLineWidthChange(parseInt(e.target.value))}
                        
                    >
                        <NativeSelectOption value={80}>80</NativeSelectOption>
                        <NativeSelectOption value={100}>100</NativeSelectOption>
                        <NativeSelectOption value={120}>120</NativeSelectOption>
                        <NativeSelectOption value={160}>160</NativeSelectOption>
                    </NativeSelect>
                </div>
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
                {/* Input - JSON */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">JSON</span>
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

                {/* Output - YAML */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">YAML</span>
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
                        id="yaml-output"
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
                        dangerouslySetInnerHTML={{ __html: highlightYaml(output) }}
                    />
                </Card>
            </div>

        </div>
    )
}