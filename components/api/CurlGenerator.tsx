"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS"

interface Header {
    key: string
    value: string
}

export default function CurlGenerator({ t }: { t: Dictionary["components"]["api"] }) {
    const [url, setUrl] = useState<string>("https://api.example.com/users")
    const [method, setMethod] = useState<Method>("GET")
    const [headers, setHeaders] = useState<Header[]>([
        { key: "Content-Type", value: "application/json" },
        { key: "Accept", value: "application/json" },
    ])
    const [body, setBody] = useState<string>(`{
  "name": "John Doe",
  "email": "john@example.com",
  "role": "admin"
}`)
    const [curlCommand, setCurlCommand] = useState<string>("")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.adjustTheOptionsToBuild
    })
    
    const [includeHeaders, setIncludeHeaders] = useState<boolean>(true)
    const [includeBody, setIncludeBody] = useState<boolean>(true)
    const [verbose, setVerbose] = useState<boolean>(false)
    const [followRedirects, setFollowRedirects] = useState<boolean>(false)
    const [insecure, setInsecure] = useState<boolean>(false)
    const isFirstRender = useRef(true)

    // CURL komutu oluştur
    const generateCurl = useCallback(() => {
        if (!url.trim()) {
            setStatus({
                type: "error",
                msg: t.enterAValidUrl
            })
            return
        }

        const parts: string[] = ["curl"]

        // Method
        if (method !== "GET") {
            parts.push(`-X ${method}`)
        }

        // Headers
        if (includeHeaders) {
            for (const header of headers) {
                if (header.key.trim()) {
                    parts.push(`-H "${header.key}: ${header.value}"`)
                }
            }
        }

        // Body
        if (includeBody && (method === "POST" || method === "PUT" || method === "PATCH") && body.trim()) {
            // JSON formatını kontrol et
            try {
                JSON.parse(body)
                parts.push(`-d '${body.replace(/'/g, "'\\''")}'`)
            } catch {
                // JSON değilse raw olarak gönder
                parts.push(`-d '${body.replace(/'/g, "'\\''")}'`)
            }
        }

        // Follow redirects
        if (followRedirects) {
            parts.push("-L")
        }

        // Insecure
        if (insecure) {
            parts.push("-k")
        }

        // Verbose
        if (verbose) {
            parts.push("-v")
        }

        // URL (tırnak içine al)
        parts.push(`"${url}"`)

        const command = parts.join(" ")
        setCurlCommand(command)

        setStatus({
            type: "ok",
            msg: t.curlCommandCreated,
            meta: format(t.paramCount, { count: parts.length - 1 })
        })
    }, [url, method, headers, body, includeHeaders, includeBody, verbose, followRedirects, insecure, t])

    // İlk yükleme - sadece bir kere çalışsın
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            generateCurl()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Zamanlayıcı, seçenek güncellendikten sonraki fonksiyonu çağırmalı
    const latestGenerateCurl = useRef(generateCurl)
    useEffect(() => {
        latestGenerateCurl.current = generateCurl
    })

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyCurl = () => {
        if (!curlCommand) {
            showToast(t.noCommandToCopy)
            return
        }
        navigator.clipboard.writeText(curlCommand).then(() => showToast(t.copied))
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

    // Örnek URL'ler
    const examples = [
        { label: "JSONPlaceholder", url: "https://jsonplaceholder.typicode.com/posts" },
        { label: "GitHub API", url: "https://api.github.com/repos/vercel/next.js" },
        { label: "HTTPBin", url: "https://httpbin.org/post" },
        { label: "OpenWeather", url: "https://api.openweathermap.org/data/2.5/weather?q=London" },
    ]

    // Body örnekleri
    const bodyExamples = [
        { label: t.user, body: `{
  "name": "John Doe",
  "email": "john@example.com",
  "role": "admin"
}` },
        { label: t.post, body: `{
  "title": "My First Post",
  "body": "Lorem ipsum dolor sit amet...",
  "userId": 1
}` },
        { label: t.update, body: `{
  "name": "Jane Smith",
  "email": "jane@example.com"
}` },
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

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.url}
                        onClick={() => {
                            setUrl(example.url)
                            setTimeout(() => latestGenerateCurl.current(), 50)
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
                    onClick={generateCurl}
                    
                >
                    {t.generate}
                </Button>
                <Button variant="outline"
                    onClick={copyCurl}
                    
                >
                    {t.copy}
                </Button>
                <Button variant="outline"
                    onClick={() => {
                        copyCurl()
                    }}
                    
                >
                    ⚡ {t.terminalLabel}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${
                    status.type === "ok" ? "bg-success" :
                        status.type === "error" ? "bg-destructive" :
                            "bg-foreground/20"
                }`} />
                <span className={
                    status.type === "ok" ? "text-success" :
                        status.type === "error" ? "text-destructive" :
                            "text-muted-foreground"
                }>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* URL */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">URL</span>
                    <span className="text-xs text-muted-foreground/80">https://...</span>
                </CardHeader>
                <Input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://api.example.com/endpoint"
                    className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Method */}
            <div className="flex flex-wrap gap-1.5">
                {(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"] as Method[]).map((m) => (
                    <Button variant="outline" size="xs"
                        key={m}
                        onClick={() => {
                            setMethod(m)
                            setTimeout(() => latestGenerateCurl.current(), 50)
                        }}
                        
                    >
                        {m}
                    </Button>
                ))}
            </div>

            {/* Headers */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headersLabel}</span>
                    <div className="flex gap-2">
                        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                            <Checkbox
                                
                                checked={includeHeaders}
                                onCheckedChange={(checked) => {
                                    setIncludeHeaders(checked)
                                    setTimeout(() => latestGenerateCurl.current(), 50)
                                }}
                                
                            />
                            {t.include}
                        </label>
                        <Button variant="outline" size="xs"
                            onClick={addHeader}
                            
                        >
                            {t.add}
                        </Button>
                    </div>
                </CardHeader>
                <div className="p-4 space-y-2">
                    {headers.map((header, index) => (
                        <div key={index} className="flex gap-2 items-center">
                            <Input
                                type="text"
                                value={header.key}
                                onChange={(e) => updateHeader(index, "key", e.target.value)}
                                placeholder={t.headerName}
                                className="flex-1 min-w-[80px] text-sm"
                            />
                            <span className="text-muted-foreground/80">:</span>
                            <Input
                                type="text"
                                value={header.value}
                                onChange={(e) => updateHeader(index, "value", e.target.value)}
                                placeholder={t.value}
                                className="flex-1 min-w-[80px] text-sm"
                            />
                            <Button variant="ghost"
                                onClick={() => removeHeader(index)}
                                
                            >
                                ✕
                            </Button>
                        </div>
                    ))}
                    {headers.length === 0 && (
                        <div className="text-center text-muted-foreground/80 text-sm py-2">
                            {t.clickAddToAddA}
                        </div>
                    )}
                </div>
            </Card>

            {/* Body */}
            {(method === "POST" || method === "PUT" || method === "PATCH") && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.bodyLabel}</span>
                        <div className="flex gap-2 items-center">
                            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                                <Checkbox
                                    
                                    checked={includeBody}
                                    onCheckedChange={(checked) => {
                                        setIncludeBody(checked)
                                        setTimeout(() => latestGenerateCurl.current(), 50)
                                    }}
                                    
                                />
                                {t.include}
                            </label>
                            <div className="flex gap-1">
                                {bodyExamples.map((example) => (
                                    <Button variant="outline"
                                        key={example.label}
                                        onClick={() => setBody(example.body)}
                                        className="text-[10px]"
                                    >
                                        {example.label}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </CardHeader>
                    <Textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder={t.jsonBodyPlaceholder}
                        spellCheck={false}
                        className="w-full min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            )}

            {/* Options */}
            <div className="flex flex-wrap gap-4 p-3 bg-card border border-border rounded-lg">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={verbose}
                        onCheckedChange={(checked) => {
                            setVerbose(checked)
                            setTimeout(() => latestGenerateCurl.current(), 50)
                        }}
                        
                    />
                    {t.verboseOption}
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={followRedirects}
                        onCheckedChange={(checked) => {
                            setFollowRedirects(checked)
                            setTimeout(() => latestGenerateCurl.current(), 50)
                        }}
                        
                    />
                    {t.redirectsOption}
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={insecure}
                        onCheckedChange={(checked) => {
                            setInsecure(checked)
                            setTimeout(() => latestGenerateCurl.current(), 50)
                        }}
                        
                    />
                    {t.insecureOption}
                </label>
            </div>

            {/* Generated Curl Command */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.curlCommand}</span>
                    <div className="flex gap-1">
                        <span className="text-xs text-muted-foreground/80">{format(t.paramCount, { count: curlCommand.split(' ').length - 1 })}</span>
                        <Button variant="outline" size="xs"
                            onClick={copyCurl}
                            
                        >
                            {t.copy}
                        </Button>
                    </div>
                </CardHeader>
                <div className="p-4 font-mono text-sm text-warning whitespace-pre-wrap break-all max-h-48 overflow-auto">
                    {curlCommand || t.adjustTheOptionsToBuild2}
                </div>
            </Card>

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutCurl}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 CURL</span>
                        <br />{t.commandLineHttpClient}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.use}</span>
                        <br />{t.apiTestingDebuggingAutomation}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.tip}</span>
                        <br />{t.pasteItIntoATerminal}
                    </div>
                </div>
            </Card>

        </div>
    )
}