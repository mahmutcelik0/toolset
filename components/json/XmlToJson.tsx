"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { XMLParser, XMLValidator } from "fast-xml-parser"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<root>
  <user>
    <id>1</id>
    <name>John Smith</name>
    <email>john@example.com</email>
    <active>true</active>
    <roles>
      <role>admin</role>
      <role>editor</role>
    </roles>
    <address>
      <city>London</city>
      <zip>34000</zip>
    </address>
  </user>
  <total>42</total>
  <timestamp></timestamp>
</root>`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function XmlToJson({ t }: { t: Dictionary["components"]["json"] }) {
    const [input, setInput] = useState<string>(SAMPLE)
    const [output, setOutput] = useState<string>("")
    const [indent, setIndent] = useState<number>(2)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.xmlHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // XML to JSON dönüşümü
    const convert = useCallback((val: string, ind: number) => {
        if (!val.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.pasteXml
            })
            return
        }

        try {
            const parser = new XMLParser({
                ignoreAttributes: false,
                parseAttributeValue: true,
                trimValues: true
            })

            const check = XMLValidator.validate(val)
            if (check !== true) throw new Error(`${check.err.msg} (line ${check.err.line})`)
            const parsed = parser.parse(val)
            const jsonStr = JSON.stringify(parsed, null, ind)
            setOutput(jsonStr)

            const byteSize = new Blob([jsonStr]).size
            const lineCount = jsonStr.split('\n').length

            setStatus({
                type: "ok",
                msg: t.xmlToJson,
                meta: format(t.bytesLines, { bytes: byteSize, lines: lineCount })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: format(t.invalidXmlError, { error: error.message })
            })
        }
    }, [t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => convert(val, indent), 300)
    }, [indent, convert])

    // Indent değişikliği
    const onIndentChange = useCallback((val: number) => {
        setIndent(val)
        convert(input, val)
    }, [input, convert])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convert(SAMPLE, indent)
        }
    }, [indent, convert])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: t.pasteXml
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE)
        convert(SAMPLE, indent)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        const text = document.getElementById("json-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToCopy)
            return
        }
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // İndir
    const downloadOutput = () => {
        const text = document.getElementById("json-output")?.innerText ?? ""
        if (!text) {
            showToast(t.nothingToDownload)
            return
        }
        const a = document.createElement("a")
        a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }))
        a.download = "output.json"
        a.click()
        showToast(t.downloading)
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            convert(text, indent)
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

    // JSON output'u highlight et
    const highlightJson = (text: string) => {
        if (!text) return ""
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(
                /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|[{}[\],:])/g,
                (m: string) => {
                    if (/^"/.test(m)) {
                        return /:$/.test(m)
                            ? `<span style="color:#7cb9e8">${m}</span>`
                            : `<span style="color:#a8d8a8">${m}</span>`
                    }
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
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => convert(input, indent)}
                    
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
                        <NativeSelectOption value={0}>{t.minify}</NativeSelectOption>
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
                {/* Input - XML */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">XML</span>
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
                        placeholder="<root><key>value</key></root>"
                        spellCheck={false}
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output - JSON */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">JSON</span>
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
                        id="json-output"
                        className="flex-1 min-h-96 p-4 font-mono text-sm leading-relaxed overflow-auto whitespace-pre select-text"
                        dangerouslySetInnerHTML={{ __html: highlightJson(output) }}
                    />
                </Card>
            </div>

        </div>
    )
}