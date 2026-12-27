"use client"

import { format as fill } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { XMLBuilder } from "fast-xml-parser"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `{
  "user": {
    "id": 1,
    "name": "John Smith",
    "email": "john@example.com",
    "active": true,
    "roles": {
      "role": ["admin", "editor"]
    },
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

export default function JsonToXml({ t }: { t: Dictionary["components"]["json"] }) {
    const [input, setInput] = useState<string>(SAMPLE)
    const [output, setOutput] = useState<string>("")
    const [rootName, setRootName] = useState<string>("root")
    const [format, setFormat] = useState<boolean>(true)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.jsonHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // JSON to XML dönüşümü
    const convert = useCallback((val: string, root: string, pretty: boolean) => {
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

            // Önce XML için wrapper oluşturalım
            const wrappedData: Record<string, unknown> = {}
            // XML tek kök ister: kök dizi <item> öğelerine sarılır; anahtarlar geçerli etiket adına çevrilir
            const tagName = (key: string) => key.replace(/[^\p{L}\p{N}_.\-@]/gu, "_").replace(/^(?![\p{L}_@])/u, "_")
            const safe = (value: unknown): unknown =>
                Array.isArray(value) ? value.map(safe)
                    : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).map(([k, v]) => [tagName(k), safe(v)]))
                        : value
            wrappedData[tagName(root || "root")] = Array.isArray(parsed) ? { item: safe(parsed) } : safe(parsed)

            // XML Builder oluştur
            const builder = new XMLBuilder({
                ignoreAttributes: false,
                format: pretty,
                indentBy: "  ",
                suppressEmptyNode: true
            })

            const xml = builder.build(wrappedData)
            setOutput(xml)

            const lineCount = xml.split('\n').length
            const byteSize = new Blob([xml]).size

            setStatus({
                type: "ok",
                msg: t.jsonToXml,
                meta: fill(t.bytesLines, { bytes: byteSize, lines: lineCount })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: fill(t.invalidJsonError, { error: error.message })
            })
        }
    }, [t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => convert(val, rootName, format), 300)
    }, [rootName, format, convert])

    // Root name değişikliği
    const onRootNameChange = useCallback((val: string) => {
        setRootName(val)
        convert(input, val, format)
    }, [input, format, convert])

    // Format değişikliği
    const onFormatChange = useCallback((val: boolean) => {
        setFormat(val)
        convert(input, rootName, val)
    }, [input, rootName, convert])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convert(SAMPLE, rootName, format)
        }
    }, [rootName, format, convert])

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
        convert(SAMPLE, rootName, format)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        const text = document.getElementById("xml-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToCopy)
            return
        }
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // İndir
    const downloadOutput = () => {
        const text = document.getElementById("xml-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToDownload)
            return
        }
        const a = document.createElement("a")
        a.href = URL.createObjectURL(new Blob([text], { type: "application/xml" }))
        a.download = "output.xml"
        a.click()
        showToast(t.downloading)
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            convert(text, rootName, format)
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

    // XML output'u highlight et (basit highlight)
    const highlightXml = (text: string) => {
        if (!text) return ""
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(
                /(&lt;)(\/?)([a-zA-Z_][a-zA-Z0-9_\-]*)(\s*)([^&]*?)(\/?)(&gt;)/g,
                (_: string, open: string, slash: string, tagName: string, _spaces: string, attrs: string, selfClose: string, close: string) => {
                    let result = `<span style="color:#7cb9e8">${open}${slash}${tagName}</span>`
                    if (attrs) {
                        result += attrs.replace(
                            /([a-zA-Z_][a-zA-Z0-9_\-]*)="([^"]*)"/g,
                            (_match: string, attr: string, value: string) =>
                                ` <span style="color:#c9a0dc">${attr}</span>=<span style="color:#a8d8a8">"${value}"</span>`
                        )
                    }
                    if (selfClose) result += selfClose
                    result += `<span style="color:#7cb9e8">${close}</span>`
                    return result
                }
            )
            .replace(
                /(&lt;!--)(.*?)(--&gt;)/g,
                (_: string, open: string, comment: string, close: string) =>
                    `<span style="color:#ff8c69">${open}${comment}${close}</span>`
            )
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => convert(input, rootName, format)}
                    
                >
                    {t.convert}{" "}</Button>
                <div className="w-px h-5 bg-foreground/10" />
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.rootElement}</label>
                    <Input
                        type="text"
                        value={rootName}
                        onChange={(e) => onRootNameChange(e.target.value)}
                        className="text-sm w-24"
                        placeholder="root"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.formatLabel}</label>
                    <Button variant={format ? "default" : "outline"}
                        onClick={() => onFormatChange(true)}
                        
                    >
                        {t.pretty}{" "}</Button>
                    <Button variant={!format ? "default" : "outline"}
                        onClick={() => onFormatChange(false)}
                        
                    >
                        {t.minify}{" "}</Button>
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

                {/* Output - XML */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">XML</span>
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
                        id="xml-output"
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
                        dangerouslySetInnerHTML={{ __html: highlightXml(output) }}
                    />
                </Card>
            </div>

        </div>
    )
}