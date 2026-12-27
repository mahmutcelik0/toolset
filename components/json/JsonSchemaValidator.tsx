"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import Ajv, { type ErrorObject } from "ajv"
import addFormats from "ajv-formats"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_SCHEMA = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "user": {
      "type": "object",
      "properties": {
        "id": { "type": "integer", "minimum": 1 },
        "name": { "type": "string", "minLength": 2 },
        "email": { "type": "string", "format": "email" },
        "active": { "type": "boolean" },
        "roles": {
          "type": "array",
          "items": { "type": "string" },
          "minItems": 1
        },
        "address": {
          "type": "object",
          "properties": {
            "city": { "type": "string" },
            "zip": { "type": "string" }
          }
        }
      },
      "required": ["id", "name", "email"]
    },
    "total": { "type": "integer", "minimum": 0 },
    "timestamp": { "type": ["string", "null"] }
  },
  "required": ["user"]
}`

const SAMPLE_DATA = `{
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
    type: "idle" | "valid" | "invalid"
    msg: string
    meta?: string
}

interface ValidationError {
    path: string
    message: string
    params?: Record<string, unknown>
}

// Error params tipleri
interface ErrorParams {
    allowedValues?: unknown[]
    additionalProperty?: string
    minimum?: number
    maximum?: number
    minLength?: number
    maxLength?: number
    minItems?: number
    maxItems?: number
    [key: string]: unknown
}

export default function JsonSchemaValidator({ t }: { t: Dictionary["components"]["json"] }) {
    const [schema, setSchema] = useState<string>(SAMPLE_SCHEMA)
    const [data, setData] = useState<string>(SAMPLE_DATA)
    const [errors, setErrors] = useState<ValidationError[]>([])
    const [isValid, setIsValid] = useState<boolean>(true)
    const [status, setStatus] = useState<Status>({
        type: "valid",
        msg: t.matchesSchema
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Validasyon fonksiyonu
    const validate = useCallback((sch: string, dat: string) => {
        if (!sch.trim() || !dat.trim()) {
            setErrors([])
            setIsValid(true)
            setStatus({
                type: "idle",
                msg: t.schemaHint
            })
            return
        }

        try {
            const ajv = new Ajv({
                allErrors: true,
                verbose: true
            })
            addFormats(ajv)

            const parsedSchema = JSON.parse(sch)
            const parsedData = JSON.parse(dat)

            const validateFn = ajv.compile(parsedSchema)
            const valid = validateFn(parsedData)

            setIsValid(valid)

            if (valid) {
                setErrors([])
                setStatus({
                    type: "valid",
                    msg: t.matchesSchema
                })
            } else {
                const errorList: ValidationError[] = (validateFn.errors || []).map((err: ErrorObject) => ({
                    path: err.instancePath || '/',
                    message: err.message || t.invalidValue,
                    params: err.params as Record<string, unknown> | undefined
                }))
                setErrors(errorList)
                setStatus({
                    type: "invalid",
                    msg: format(t.errorsFound, { count: errorList.length })
                })
            }
        } catch (e) {
            const error = e as Error
            setErrors([])
            setIsValid(false)
            setStatus({
                type: "invalid",
                msg: `${error.message}`
            })
        }
    }, [t])

    // Schema değişikliği
    const onSchemaChange = useCallback((val: string) => {
        setSchema(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => validate(val, data), 400)
    }, [data, validate])

    // Data değişikliği
    const onDataChange = useCallback((val: string) => {
        setData(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => validate(schema, val), 400)
    }, [schema, validate])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            validate(SAMPLE_SCHEMA, SAMPLE_DATA)
        }
    }, [validate])

    // Formatla
    const formatJSON = (val: string): string => {
        try {
            return JSON.stringify(JSON.parse(val), null, 2)
        } catch {
            return val
        }
    }

    const formatSchema = () => setSchema(formatJSON(schema))
    const formatData = () => setData(formatJSON(data))

    // Temizle
    const doClear = () => {
        setSchema("")
        setData("")
        setErrors([])
        setIsValid(true)
        setStatus({
            type: "idle",
            msg: t.schemaHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setSchema(SAMPLE_SCHEMA)
        setData(SAMPLE_DATA)
        validate(SAMPLE_SCHEMA, SAMPLE_DATA)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        const result = {
            valid: isValid,
            errors: errors
        }
        navigator.clipboard.writeText(JSON.stringify(result, null, 2))
            .then(() => showToast(t.copied))
    }

    // Yapıştır - Schema
    const handlePasteSchema = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setSchema(text)
            validate(text, data)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Yapıştır - Data
    const handlePasteData = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setData(text)
            validate(schema, text)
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

    // Hata mesajını güvenli şekilde render et
    const renderErrorDetails = (params: Record<string, unknown> | undefined) => {
        if (!params) return null

        const details: string[] = []

        if (params.allowedValues && Array.isArray(params.allowedValues)) {
            details.push(format(t.allowed, { values: params.allowedValues.join(', ') }))
        }
        if (params.additionalProperty) {
            details.push(format(t.extraProperty, { name: String(params.additionalProperty) }))
        }
        if (params.minimum !== undefined) {
            details.push(format(t.minimum, { value: String(params.minimum) }))
        }
        if (params.maximum !== undefined) {
            details.push(format(t.maximum, { value: String(params.maximum) }))
        }
        if (params.minLength !== undefined) {
            details.push(format(t.minLength, { value: String(params.minLength) }))
        }
        if (params.maxLength !== undefined) {
            details.push(format(t.maxLength, { value: String(params.maxLength) }))
        }
        if (params.minItems !== undefined) {
            details.push(format(t.minItems, { value: String(params.minItems) }))
        }
        if (params.maxItems !== undefined) {
            details.push(format(t.maxItems, { value: String(params.maxItems) }))
        }

        if (details.length === 0) return null

        return (
            <div className="text-muted-foreground/80 text-xs mt-1">
                {details.join(' · ')}
            </div>
        )
    }

    // Hataları render et
    const renderErrors = () => {
        if (errors.length === 0) {
            return <div className="text-muted-foreground text-center py-4">{t.noErrors}</div>
        }

        return (
            <div className="space-y-2">
                {errors.map((err, i) => (
                    <div key={i} className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm font-mono">
                        <div className="flex items-start gap-2">
                            <span className="text-destructive font-bold">#{i + 1}</span>
                            <div className="flex-1">
                                <div className="text-destructive">{err.message}</div>
                                <div className="text-muted-foreground text-xs mt-1">{t.path}{" "}{err.path}</div>
                                {renderErrorDetails(err.params)}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => validate(schema, data)}
                    
                >
                    {t.validate}{" "}</Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}{" "}</Button>
                <Button variant="outline"
                    onClick={doLoadSample}
                    
                >
                    {t.sample}{" "}</Button>
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}{" "}</Button>
            </div>

            {/* Status */}
            <div className={`flex items-center gap-3 p-4 rounded-lg border ${getStatusColor()}`}>
                <div className={`w-2 h-2 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground ml-2 text-xs">{status.meta}</span>}
                {errors.length > 0 && (
                    <span className="text-muted-foreground/80 ml-auto text-xs">{errors.length}{" "}{t.errorUnit}</span>
                )}
            </div>

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Schema */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.schemaTitle}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={formatSchema}
                                
                            >
                                {t.format}{" "}</Button>
                            <Button variant="outline" size="xs"
                                onClick={handlePasteSchema}
                                
                            >
                                {t.paste}{" "}</Button>
                        </div>
                    </CardHeader>
                    <Textarea
                        value={schema}
                        onChange={(e) => onSchemaChange(e.target.value)}
                        placeholder='{ "$schema": "..." }'
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Data */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.dataTitle}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={formatData}
                                
                            >
                                {t.format}{" "}</Button>
                            <Button variant="outline" size="xs"
                                onClick={handlePasteData}
                                
                            >
                                {t.paste}{" "}</Button>
                        </div>
                    </CardHeader>
                    <Textarea
                        value={data}
                        onChange={(e) => onDataChange(e.target.value)}
                        placeholder='{ "key": "value" }'
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed resize-none text-destructive field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Errors */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.validationErrors}</span>
                    <span className="text-xs text-muted-foreground/80">{errors.length}{" "}{t.errorUnit}</span>
                </CardHeader>
                <div className="p-4 max-h-64 overflow-auto">
                    {renderErrors()}
                </div>
            </Card>

        </div>
    )
}