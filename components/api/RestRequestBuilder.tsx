"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"

type Status = {
    type: "idle" | "ok" | "error" | "loading"
    msg: string
    meta?: string
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS"

interface Header {
    key: string
    value: string
}

interface QueryParam {
    key: string
    value: string
}

// JSON değeri için tip tanımı
type JsonValue =
    | string
    | number
    | boolean
    | null
    | JsonValue[]
    | { [key: string]: JsonValue }

interface ResponseData {
    status: number
    statusText: string
    headers: Record<string, string>
    data: JsonValue | string
    time: number
    size: number
}

export default function RestRequestBuilder({ t }: { t: Dictionary["components"]["api"] }) {
    const [url, setUrl] = useState<string>("https://jsonplaceholder.typicode.com/posts/1")
    const [method, setMethod] = useState<Method>("GET")
    const [headers, setHeaders] = useState<Header[]>([
        { key: "Content-Type", value: "application/json" },
        { key: "Accept", value: "application/json" },
    ])
    const [queryParams, setQueryParams] = useState<QueryParam[]>([
        { key: "", value: "" },
    ])
    const [body, setBody] = useState<string>(`{
  "title": "foo",
  "body": "bar",
  "userId": 1
}`)
    const [response, setResponse] = useState<ResponseData | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterTheRequestDetailsAnd
    })
    
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [rawResponse, setRawResponse] = useState<string>("")
    const [showRaw, setShowRaw] = useState<boolean>(false)
    const [bodyType, setBodyType] = useState<"json" | "text" | "form">("json")
    const isFirstRender = useRef(true)

    // URL'ye query parametrelerini ekle
    const buildUrl = useCallback(() => {
        const params = queryParams.filter(p => p.key.trim())
        if (params.length === 0) return url

        const urlObj = new URL(url)
        for (const param of params) {
            urlObj.searchParams.append(param.key, param.value)
        }
        return urlObj.toString()
    }, [url, queryParams])

    // İstek gönder
    const sendRequest = useCallback(async () => {
        if (!url.trim()) {
            setStatus({
                type: "error",
                msg: t.enterAValidUrl
            })
            return
        }

        let fullUrl: string
        try {
            fullUrl = new URL(buildUrl()).toString()
        } catch {
            setStatus({ type: "error", msg: t.enterAValidUrl })
            return
        }
        const headersObj: Record<string, string> = {}
        for (const header of headers) {
            if (header.key.trim()) {
                headersObj[header.key] = header.value
            }
        }

        const options: RequestInit = {
            method,
            headers: headersObj,
        }

        // Body ekle
        if (method !== "GET" && method !== "HEAD" && body.trim()) {
            if (bodyType === "json") {
                headersObj["Content-Type"] = "application/json"
                try {
                    options.body = JSON.stringify(JSON.parse(body))
                } catch {
                    options.body = body
                }
            } else if (bodyType === "form") {
                headersObj["Content-Type"] = "application/x-www-form-urlencoded"
                options.body = body
            } else {
                options.body = body
            }
        }

        setIsLoading(true)
        setStatus({
            type: "loading",
            msg: t.sendingRequest
        })

        const startTime = Date.now()

        try {
            const response = await fetch(fullUrl, options)
            const endTime = Date.now()
            const time = endTime - startTime

            const responseHeaders: Record<string, string> = {}
            response.headers.forEach((value, key) => {
                responseHeaders[key] = value
            })

            const text = await response.text()
            const size = text.length
            let data: JsonValue | string = text

            // JSON ise parse et
            const contentType = response.headers.get("content-type") || ""
            if (contentType.includes("application/json")) {
                try {
                    data = JSON.parse(text)
                } catch {
                    data = text
                }
            }

            setResponse({
                status: response.status,
                statusText: response.statusText,
                headers: responseHeaders,
                data,
                time,
                size
            })

            setRawResponse(text)

            const statusColor = response.status >= 200 && response.status < 300 ? "✅" :
                response.status >= 300 && response.status < 400 ? "🔄" :
                    response.status >= 400 && response.status < 500 ? "⚠️" : "❌"

            setStatus({
                type: "ok",
                msg: `${statusColor} ${response.status} ${response.statusText}`,
                meta: `${time}ms · ${format(t.bytesValue, { n: size })}`
            })
        } catch (error) {
            const err = error as Error
            setStatus({
                type: "error",
                msg: `${t.errorPrefix}: ${err.message}`
            })
            setResponse(null)
        } finally {
            setIsLoading(false)
        }
    }, [url, method, headers, body, bodyType, buildUrl, t])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
        }
    }, [])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResponse = () => {
        if (!response) {
            showToast(t.noResponseToCopy)
            return
        }
        const text = typeof response.data === 'string' ? response.data : JSON.stringify(response.data, null, 2)
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // JSON formatla
    const formatJson = () => {
        try {
            const parsed = JSON.parse(body)
            setBody(JSON.stringify(parsed, null, 2))
        } catch {
            showToast(t.invalidJsonFormat)
        }
    }

    // Header ekle
    const addHeader = () => {
        setHeaders([...headers, { key: "", value: "" }])
    }

    // Header kaldır
    const removeHeader = (index: number) => {
        setHeaders(headers.filter((_, i) => i !== index))
    }

    // Header güncelle
    const updateHeader = (index: number, field: "key" | "value", value: string) => {
        const newHeaders = [...headers]
        newHeaders[index][field] = value
        setHeaders(newHeaders)
    }

    // Query param ekle
    const addQueryParam = () => {
        setQueryParams([...queryParams, { key: "", value: "" }])
    }

    // Query param kaldır
    const removeQueryParam = (index: number) => {
        setQueryParams(queryParams.filter((_, i) => i !== index))
    }

    // Query param güncelle
    const updateQueryParam = (index: number, field: "key" | "value", value: string) => {
        const newParams = [...queryParams]
        newParams[index][field] = value
        setQueryParams(newParams)
    }

    // Örnekler
    const examples = [
        { label: t.getPost, url: "https://jsonplaceholder.typicode.com/posts/1", method: "GET" as Method },
        { label: t.getUsers, url: "https://jsonplaceholder.typicode.com/users", method: "GET" as Method },
        { label: t.postNewPost, url: "https://jsonplaceholder.typicode.com/posts", method: "POST" as Method },
        { label: t.putUpdate, url: "https://jsonplaceholder.typicode.com/posts/1", method: "PUT" as Method },
        { label: t.deleteRemove, url: "https://jsonplaceholder.typicode.com/posts/1", method: "DELETE" as Method },
    ]

    // Method renkleri
    const methodColors: Record<Method, string> = {
        GET: "bg-success/20 text-success border-success/30",
        POST: "bg-secondary/35 text-primary border-secondary",
        PUT: "bg-warning/20 text-warning border-warning/30",
        PATCH: "bg-purple-500/20 text-purple-400 border-purple-500/30",
        DELETE: "bg-destructive/20 text-destructive border-destructive/30",
        HEAD: "bg-gray-500/20 text-gray-400 border-gray-500/30",
        OPTIONS: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    }

    // Status badge rengi
    const getStatusColor = (status: number) => {
        if (status >= 200 && status < 300) return "text-success"
        if (status >= 300 && status < 400) return "text-primary"
        if (status >= 400 && status < 500) return "text-warning"
        if (status >= 500) return "text-destructive"
        return "text-muted-foreground"
    }

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.label}
                        onClick={() => {
                            setUrl(example.url)
                            setMethod(example.method)
                            if (example.method === "GET" || example.method === "DELETE") {
                                setBody("")
                            }
                        }}
                        className="text-[10px]"
                    >
                        {example.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={sendRequest}
                    disabled={isLoading}
                    
                >
                    {isLoading ? t.sending : t.send}
                </Button>
                {response && (
                    <>
                        <Button variant="outline"
                            onClick={copyResponse}
                            
                        >
                            {t.copyResponse}
                        </Button>
                        <Button variant={showRaw ? "secondary" : "outline"}
                            onClick={() => setShowRaw(!showRaw)}
                            
                        >
                            {showRaw ? t.formatted2 : t.raw}
                        </Button>
                    </>
                )}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${
                    status.type === "ok" ? "bg-success" :
                        status.type === "error" ? "bg-destructive" :
                            status.type === "loading" ? "bg-warning" :
                                "bg-foreground/20"
                }`} />
                <span className={
                    status.type === "ok" ? "text-success" :
                        status.type === "error" ? "text-destructive" :
                            status.type === "loading" ? "text-warning" :
                                "text-muted-foreground"
                }>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* URL & Method */}
            <div className="flex flex-wrap gap-2">
                <Card className="gap-0 py-0 flex-1 min-w-[150px]">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">URL</span>
                    </CardHeader>
                    <Input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://api.example.com/endpoint"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.method}</span>
                    </CardHeader>
                    <div className="flex flex-wrap gap-1 p-2">
                        {(["GET", "POST", "PUT", "PATCH", "DELETE"] as Method[]).map((m) => (
                            <Button variant="outline"
                                key={m}
                                onClick={() => setMethod(m)}
                                className="text-[10px]"
                            >
                                {m}
                            </Button>
                        ))}
                    </div>
                </Card>
            </div>

            {/* Query Parameters */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.queryParameters}</span>
                    <Button variant="outline" size="xs"
                        onClick={addQueryParam}
                        
                    >
                        {t.add}
                    </Button>
                </CardHeader>
                <div className="p-4 space-y-2">
                    {queryParams.map((param, index) => (
                        <div key={index} className="flex gap-2 items-center">
                            <Input
                                type="text"
                                value={param.key}
                                onChange={(e) => updateQueryParam(index, "key", e.target.value)}
                                placeholder={t.key}
                                className="flex-1 min-w-[60px] text-sm"
                            />
                            <span className="text-muted-foreground/80">=</span>
                            <Input
                                type="text"
                                value={param.value}
                                onChange={(e) => updateQueryParam(index, "value", e.target.value)}
                                placeholder={t.value}
                                className="flex-1 min-w-[60px] text-sm"
                            />
                            <Button variant="ghost"
                                onClick={() => removeQueryParam(index)}
                                
                            >
                                ✕
                            </Button>
                        </div>
                    ))}
                    {queryParams.length === 1 && !queryParams[0].key && (
                        <div className="text-center text-muted-foreground/80 text-sm py-2">
                            {t.clickAddToAddA2}
                        </div>
                    )}
                </div>
            </Card>

            {/* Headers */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headersLabel}</span>
                    <Button variant="outline" size="xs"
                        onClick={addHeader}
                        
                    >
                        {t.add}
                    </Button>
                </CardHeader>
                <div className="p-4 space-y-2">
                    {headers.map((header, index) => (
                        <div key={index} className="flex gap-2 items-center">
                            <Input
                                type="text"
                                value={header.key}
                                onChange={(e) => updateHeader(index, "key", e.target.value)}
                                placeholder={t.headerName}
                                className="flex-1 min-w-[60px] text-sm"
                            />
                            <span className="text-muted-foreground/80">:</span>
                            <Input
                                type="text"
                                value={header.value}
                                onChange={(e) => updateHeader(index, "value", e.target.value)}
                                placeholder={t.value}
                                className="flex-1 min-w-[60px] text-sm"
                            />
                            <Button variant="ghost"
                                onClick={() => removeHeader(index)}
                                
                            >
                                ✕
                            </Button>
                        </div>
                    ))}
                </div>
            </Card>

            {/* Body */}
            {(method === "POST" || method === "PUT" || method === "PATCH") && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.bodyLabel}</span>
                        <div className="flex gap-2">
                            <NativeSelect
                                value={bodyType}
                                onChange={(e) => setBodyType(e.target.value as "json" | "text" | "form")}
                                
                            >
                                <NativeSelectOption value="json">JSON</NativeSelectOption>
                                <NativeSelectOption value="text">{t.textOption}</NativeSelectOption>
                                <NativeSelectOption value="form">{t.formOption}</NativeSelectOption>
                            </NativeSelect>
                            {bodyType === "json" && (
                                <Button variant="outline"
                                    onClick={formatJson}
                                    className="text-[10px]"
                                >
                                    {t.format}
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <Textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={bodyType === "json" ? '{"key": "value"}' : bodyType === "form" ? "key=value&key2=value2" : "Text body..."}
                        spellCheck={false}
                        className="w-full min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            )}

            {/* Response */}
            {response && (
                <div className="border border-border rounded-xl overflow-hidden">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.response2}</span>
                        <div className="flex gap-4 text-xs">
              <span className="text-muted-foreground">
                {t.status}{" "}<span className={getStatusColor(response.status)}>{response.status} {response.statusText}</span>
              </span>
                            <span className="text-muted-foreground">
                {t.time}{" "}<span className="text-foreground">{response.time}ms</span>
              </span>
                            <span className="text-muted-foreground">
                {t.size}{" "}<span className="text-foreground">{format(t.bytesValue, { n: response.size })}</span>
              </span>
                        </div>
                    </CardHeader>
                    <div className="p-4 max-h-80 overflow-auto">
                        {showRaw ? (
                            <pre className="font-mono text-xs text-foreground/70 whitespace-pre-wrap break-all">
                {rawResponse || t.emptyResponse}
              </pre>
                        ) : (
                            <pre className="font-mono text-sm whitespace-pre-wrap break-all">
                {typeof response.data === 'string' ? (
                    <span className="text-foreground/70">{response.data}</span>
                ) : (
                    <span className="text-warning">
                    {JSON.stringify(response.data, null, 2)}
                  </span>
                )}
              </pre>
                        )}
                    </div>
                    {/* Response Headers */}
                    <div className="border-t border-border">
                        <div className="px-3 py-2 bg-muted border-b border-border">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.responseHeaders2}</span>
                        </div>
                        <div className="p-4 max-h-32 overflow-auto">
                            {Object.entries(response.headers).map(([key, value]) => (
                                <div key={key} className="flex gap-2 text-xs py-0.5 border-b border-border last:border-0">
                                    <span className="text-warning font-mono min-w-[120px]">{key}:</span>
                                    <span className="text-muted-foreground font-mono break-all">{value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutRestApis}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 REST</span>
                        <br />Representational State Transfer
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.methods}</span>
                        <br />{t.getReadPostCreatePut}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.statusCodes}</span>
                        <br />{t.n2xxSuccess3xxRedirect4xx}
                    </div>
                </div>
            </Card>

        </div>
    )
}