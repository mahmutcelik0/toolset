"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Card, CardHeader } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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

type ValidationStatus = {
    type: "idle" | "valid" | "invalid"
    msg: string
    meta?: string
}

// JSON verisi için tip tanımı - herhangi bir JSON değeri olabilir
type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue }

// JSON verisinin tipini tespit et
function getJsonType(data: JsonValue): string {
    if (data === null) return "null"
    if (Array.isArray(data)) return "array"
    return typeof data
}

// JSON verisindeki anahtar sayısını hesapla
function countKeys(data: JsonValue): number {
    if (data === null || typeof data !== "object" || Array.isArray(data)) return 0
    return Object.keys(data).length
}

interface ValidationResult {
    valid: boolean
    data: JsonValue | null
    error: string | null
    keyCount: number
    type: string
    byteSize: number
}

export default function JsonValidator({ t }: { t: Dictionary["components"]["json"] }) {
    const [input, setInput] = useState<string>(SAMPLE)
    const [validation, setValidation] = useState<ValidationResult>({
        valid: true,
        data: null,
        error: null,
        keyCount: 0,
        type: "object",
        byteSize: 0
    })
    const [status, setStatus] = useState<ValidationStatus>({
        type: "valid",
        msg: t.validJson,
        meta: `${format(t.keysCount, { count: 7 })} · 0.2 KB`
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // JSON Validasyonu
    const validateJSON = useCallback((val: string) => {
        if (!val.trim()) {
            setValidation({
                valid: false,
                data: null,
                error: t.emptyJson,
                keyCount: 0,
                type: "empty",
                byteSize: 0
            })
            setStatus({
                type: "idle",
                msg: t.pasteJson
            })
            return
        }

        try {
            const parsed: JsonValue = JSON.parse(val)
            const byteSize = new Blob([val]).size
            const keyCount = countKeys(parsed)
            const type = getJsonType(parsed)

            setValidation({
                valid: true,
                data: parsed,
                error: null,
                keyCount,
                type,
                byteSize
            })

            setStatus({
                type: "valid",
                msg: t.validJson,
                meta: `${keyCount > 0 ? format(t.keysCount, { count: keyCount }) : type} · ${(byteSize / 1024).toFixed(1)} KB`
            })
        } catch (e) {
            const error = e as Error
            setValidation({
                valid: false,
                data: null,
                error: error.message,
                keyCount: 0,
                type: "invalid",
                byteSize: 0
            })
            setStatus({
                type: "invalid",
                msg: format(t.invalidJsonError, { error: error.message })
            })
        }
    }, [t])

    // Input değişikliği - debounce ile
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => validateJSON(val), 300)
    }, [validateJSON])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            validateJSON(SAMPLE)
        }
    }, [validateJSON])

    // Formatla
    const doFormat = () => {
        if (validation.valid && validation.data !== null) {
            const formatted = JSON.stringify(validation.data, null, 2)
            setInput(formatted)
            validateJSON(formatted)
        }
    }

    // Minify
    const doMinify = () => {
        if (validation.valid && validation.data !== null) {
            const minified = JSON.stringify(validation.data)
            setInput(minified)
            validateJSON(minified)
        }
    }

    // Temizle
    const doClear = () => {
        setInput("")
        setValidation({
            valid: false,
            data: null,
            error: null,
            keyCount: 0,
            type: "empty",
            byteSize: 0
        })
        setStatus({
            type: "idle",
            msg: t.pasteJson
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE)
        validateJSON(SAMPLE)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        const text = validation.valid && validation.data !== null
            ? JSON.stringify(validation.data, null, 2)
            : validation.error || t.invalidJson

        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            validateJSON(text)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Status renkleri
    const getStatusColor = () => {
        if (status.type === "valid") return "bg-success/10 border-success/20"
        if (status.type === "invalid") return "bg-destructive/10 border-destructive/20"
        return "bg-foreground/5 border-border"
    }

    const getDotColor = () => {
        if (status.type === "valid") return "bg-success"
        if (status.type === "invalid") return "bg-destructive"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "valid") return "text-success"
        if (status.type === "invalid") return "text-destructive"
        return "text-muted-foreground"
    }

    // JSON Önizleme (valid JSON için)
    const renderPreview = () => {
        if (!validation.valid || validation.data === null) return null

        return (
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.preview}</span>
                    <div className="flex gap-1">
                        <Button variant="outline" size="xs"
                            onClick={copyResult}
                            
                        >
                            {t.copy}{" "}</Button>
                    </div>
                </CardHeader>
                <div className="p-4 font-mono text-sm text-foreground/70 overflow-auto max-h-64">
          <pre className="whitespace-pre-wrap break-all">
            {JSON.stringify(validation.data, null, 2)}
          </pre>
                </div>
            </Card>
        )
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => validateJSON(input)}
                    
                >
                    {t.validate}{" "}</Button>
                {validation.valid && (
                    <>
                        <Button variant="outline"
                            onClick={doFormat}
                            
                        >
                            {t.format}{" "}</Button>
                        <Button variant="outline"
                            onClick={doMinify}
                            
                        >
                            {t.minify}{" "}</Button>
                    </>
                )}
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
            <div className={`flex items-center gap-3 p-4 rounded-lg border ${getStatusColor()}`}>
                <div className={`w-2 h-2 rounded-full ${getDotColor()}`} />
                <div>
                    <span className={getMsgColor()}>{status.msg}</span>
                    {status.meta && (
                        <span className="text-muted-foreground ml-2 text-xs">{status.meta}</span>
                    )}
                </div>
                <div className="ml-auto flex gap-2">
                    {validation.valid && (
                        <Button variant="outline" size="xs"
                            onClick={copyResult}
                            
                        >
                            {t.copy}{" "}</Button>
                    )}
                </div>
            </div>

            {/* Editor */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.jsonInput}</span>
                    <Button variant="outline" size="xs"
                        onClick={handlePaste}
                        
                    >
                        {t.paste}{" "}</Button>
                </CardHeader>
                <Textarea
                    value={input}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder='{ "key": "value" }'
                    spellCheck={false}
                    className="w-full min-h-64 p-4 font-mono text-sm leading-relaxed resize-none text-destructive field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Preview (valid JSON için) */}
            {renderPreview()}

        </div>
    )
}