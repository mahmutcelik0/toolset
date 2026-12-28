"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useMemo, useCallback, useRef } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardHeader } from "@/components/ui/card"

type Status = {
    type: "idle" | "ok" | "error" | "loading"
    msg: string
    meta?: string
}

interface HeaderInfo {
    name: string
    value: string
    description?: string
    category?: "request" | "response" | "general"
}

interface ResponseInfo {
    url: string
    status: number
    statusText: string
    headers: HeaderInfo[]
    rawHeaders: string
    timing: number
    contentLength?: number
    contentType?: string
}

// Yaygın header açıklamaları
const getHeaderDescriptions = (t: Dictionary["components"]["api"]): Record<string, string> => ({
    "accept": t.contentTypesTheClientAccepts,
    "accept-encoding": t.compressionAlgorithmsTheClientSupports,
    "accept-language": t.languagesTheClientPrefers,
    "authorization": t.authenticationCredentials,
    "cache-control": t.cachingDirectives,
    "connection": t.connectionTypeKeepAliveClose,
    "content-encoding": t.compressionAppliedToTheContent,
    "content-length": t.contentLengthInBytes,
    "content-type": t.mimeTypeOfTheContent,
    "cookie": t.cookiesSentByTheClient,
    "cors": t.crossOriginResourceSharingSettings,
    "date": t.whenTheMessageWasCreated,
    "etag": t.entityTagCacheValidation,
    "expires": t.whenTheContentExpires,
    "host": t.serverTheRequestIsSent,
    "last-modified": t.whenTheContentWasLast,
    "location": t.redirectUrl,
    "origin": t.originOfTheRequest,
    "referer": t.urlOfThePreviousPage,
    "server": t.serverSoftwareInformation,
    "set-cookie": t.cookiesSentByTheServer,
    "strict-transport-security": t.hstsSecurityPolicy,
    "user-agent": t.clientApplicationInformation,
    "x-forwarded-for": t.realIpAddressOfThe,
    "x-powered-by": t.serverTechnologyInformation,
    "x-request-id": t.requestIdentifier,
    "x-frame-options": t.framingSecurityPolicy,
    "x-content-type-options": t.mimeTypeSecurityPolicy,
    "x-xss-protection": t.xssProtectionPolicy,
})

export default function HttpHeaderViewer({ t }: { t: Dictionary["components"]["api"] }) {
    const headerDescriptions = useMemo(() => getHeaderDescriptions(t), [t])
    const [url, setUrl] = useState<string>("https://api.github.com")
    const [result, setResult] = useState<ResponseInfo | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterAUrlAndClick
    })
    
    const [showRaw, setShowRaw] = useState<boolean>(false)
    const [filterText, setFilterText] = useState<string>("")
    const [selectedHeader, setSelectedHeader] = useState<string | null>(null)
    const [isLoading, setIsLoading] = useState<boolean>(false)

    // Header'ları fetch et
    const fetchHeaders = useCallback(async (targetUrl: string) => {
        if (!targetUrl.trim()) {
            setStatus({
                type: "error",
                msg: t.enterAValidUrl
            })
            return
        }

        // URL'yi formatla
        let formattedUrl = targetUrl.trim()
        if (!formattedUrl.startsWith("http://") && !formattedUrl.startsWith("https://")) {
            formattedUrl = "https://" + formattedUrl
        }

        setIsLoading(true)
        setStatus({
            type: "loading",
            msg: t.fetchingHeaders
        })

        const startTime = Date.now()

        try {
            const response = await fetch(formattedUrl, {
                method: "HEAD",
                headers: {
                    "User-Agent": "Mozilla/5.0 (compatible; HTTPHeaderViewer/1.0)"
                }
            })

            const endTime = Date.now()
            const timing = endTime - startTime

            // Response headers
            const headers: HeaderInfo[] = []
            const rawHeaders: string[] = []

            // Status line
            rawHeaders.push(`${response.status} ${response.statusText}`)

            response.headers.forEach((value, name) => {
                const description = headerDescriptions[name.toLowerCase()] || undefined
                let category: "request" | "response" | "general" = "response"

                // Kategori belirleme
                if (["accept", "accept-encoding", "accept-language", "authorization", "cookie", "user-agent", "host"].includes(name.toLowerCase())) {
                    category = "request"
                } else if (["content-type", "content-length", "server", "set-cookie", "location"].includes(name.toLowerCase())) {
                    category = "response"
                }

                headers.push({
                    name,
                    value,
                    description,
                    category
                })
                rawHeaders.push(`${name}: ${value}`)
            })

            // İçerik bilgileri
            const contentType = response.headers.get("content-type") || undefined
            const contentLength = response.headers.get("content-length")
                ? parseInt(response.headers.get("content-length")!)
                : undefined

            // General headers
            const generalHeaders: HeaderInfo[] = [
                { name: "URL", value: formattedUrl, category: "general" },
                { name: t.statusLabel, value: `${response.status} ${response.statusText}`, category: "general" },
                { name: t.timingLabel, value: `${timing}ms`, category: "general" },
                { name: t.contentTypeLabel, value: contentType || "N/A", category: "general" },
                { name: t.contentLengthLabel, value: contentLength ? format(t.bytesValue, { n: contentLength }) : "N/A", category: "general" },
            ]

            setResult({
                url: formattedUrl,
                status: response.status,
                statusText: response.statusText,
                headers: [...generalHeaders, ...headers],
                rawHeaders: rawHeaders.join('\n'),
                timing,
                contentLength,
                contentType
            })

            setStatus({
                type: "ok",
                msg: format(t.headersFetched, { status: `${response.status} ${response.statusText}` }),
                meta: format(t.headerCount, { count: headers.length, time: timing })
            })
        } catch (error) {
            const err = error as Error
            setResult(null)
            setStatus({
                type: "error",
                msg: format(t.fetchError, { error: err.message })
            })
        } finally {
            setIsLoading(false)
        }
    }, [t, headerDescriptions])

    // Header'ı kopyala
    const copyHeader = (name: string, value: string) => {
        const text = `${name}: ${value}`
        navigator.clipboard.writeText(text).then(() => {
            showToast(format(t.headerCopied, { name }))
        })
    }

    // Tümünü kopyala
    const copyAll = () => {
        if (!result) {
            showToast(t.noHeadersToCopy)
            return
        }
        const text = result.rawHeaders
        navigator.clipboard.writeText(text).then(() => showToast(t.allHeadersCopied))
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-success"
        if (status.type === "error") return "bg-destructive"
        if (status.type === "loading") return "bg-warning"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-success"
        if (status.type === "error") return "text-destructive"
        if (status.type === "loading") return "text-warning"
        return "text-muted-foreground"
    }

    // Status badge rengi
    const getStatusColor = (status: number) => {
        if (status >= 200 && status < 300) return "bg-success/20 text-success"
        if (status >= 300 && status < 400) return "bg-secondary/35 text-primary"
        if (status >= 400 && status < 500) return "bg-warning/20 text-warning"
        if (status >= 500) return "bg-destructive/20 text-destructive"
        return "bg-foreground/10 text-muted-foreground"
    }

    // Filtrele
    const filteredHeaders = result?.headers.filter(h =>
        h.name.toLowerCase().includes(filterText.toLowerCase()) ||
        h.value.toLowerCase().includes(filterText.toLowerCase())
    ) || []

    // Kategori etiketi
    const getCategoryLabel = (category?: "request" | "response" | "general") => {
        if (!category) return null
        const labels = {
            request: t.request,
            response: t.response,
            general: t.general
        }
        return labels[category]
    }

    const getCategoryColor = (category?: "request" | "response" | "general") => {
        if (!category) return ""
        const colors = {
            request: "border-secondary bg-secondary/35",
            response: "border-success/30 bg-success/10",
            general: "border-purple-500/30 bg-purple-500/10"
        }
        return colors[category]
    }

    // Örnek URL'ler
    const examples = [
        { label: "GitHub API", url: "https://api.github.com" },
        { label: "Google", url: "https://www.google.com" },
        { label: "JSONPlaceholder", url: "https://jsonplaceholder.typicode.com" },
        { label: "HTTPBin", url: "https://httpbin.org/get" },
    ]

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.url}
                        onClick={() => {
                            setUrl(example.url)
                            fetchHeaders(example.url)
                        }}
                        className="text-[10px]"
                    >
                        {example.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <div className="flex-1 min-w-[200px]">
                    <Input
                        type="text"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && fetchHeaders(url)}
                        placeholder="https://example.com"
                        className="w-full text-sm"
                    />
                </div>
                <Button variant="default"
                    onClick={() => fetchHeaders(url)}
                    disabled={isLoading}
                    
                >
                    {isLoading ? "⏳" : t.fetchHeaders}
                </Button>
                <Button variant="outline"
                    onClick={copyAll}
                    
                >
                    {t.copyAll}
                </Button>
                <Button variant={showRaw ? "secondary" : "outline"}
                    onClick={() => setShowRaw(!showRaw)}
                    
                >
                    {showRaw ? t.formatted : t.raw}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Results */}
            {result && (
                <>
                    {/* Summary */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.statusLabel}</div>
                            <div className={`text-lg font-mono mt-1 ${getStatusColor(result.status)}`}>
                                {result.status}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.timingLabel}</div>
                            <div className="text-lg font-mono text-foreground/80 mt-1">
                                {result.timing}ms
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.headersLabel}</div>
                            <div className="text-lg font-mono text-foreground/80 mt-1">
                                {result.headers.length}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.contentTypeLabel}</div>
                            <div className="text-sm font-mono text-muted-foreground mt-1 truncate">
                                {result.contentType || "N/A"}
                            </div>
                        </div>
                    </div>

                    {/* Search */}
                    <Card className="gap-0 py-0">
                        <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase mr-2">🔍</span>
                            <Input
                                type="text"
                                value={filterText}
                                onChange={(e) => setFilterText(e.target.value)}
                                placeholder={t.filterHeaders}
                                className="flex-1 h-6 text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                            />
                            {filterText && (
                                <Button variant="ghost" size="xs"
                                    onClick={() => setFilterText("")}
                                    
                                >
                                    ✕
                                </Button>
                            )}
                        </div>
                    </Card>

                    {/* Headers */}
                    {showRaw ? (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.rawHeaders}</span>
                                <Button variant="outline" size="xs"
                                    onClick={copyAll}
                                    
                                >
                                    {t.copy}
                                </Button>
                            </CardHeader>
                            <div className="p-4 font-mono text-xs text-foreground/70 whitespace-pre-wrap break-all max-h-96 overflow-auto">
                                {result.rawHeaders}
                            </div>
                        </Card>
                    ) : (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headers}</span>
                                <span className="text-xs text-muted-foreground/80">
                  {filteredHeaders.length} / {result.headers.length}
                </span>
                            </CardHeader>
                            <div className="max-h-96 overflow-auto">
                                {filteredHeaders.length === 0 ? (
                                    <div className="p-8 text-center text-muted-foreground/80 text-sm">
                                        {filterText ? t.noMatchingHeader : t.noHeaders}
                                    </div>
                                ) : (
                                    <table className="w-full text-sm">
                                        <thead className="sticky top-0 bg-card border-b border-border">
                                        <tr>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider w-1/3">{t.header}</th>
                                            <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider w-2/3">{t.value}</th>
                                            <th className="px-4 py-2 text-right text-xs font-medium text-muted-foreground/80 uppercase tracking-wider w-16">{t.action}</th>
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {filteredHeaders.map((header, index) => (
                                            <tr
                                                key={index}
                                                className={`border-b border-border hover:bg-foreground/5 transition-colors ${
                                                    selectedHeader === header.name ? 'bg-secondary/35' : ''
                                                }`}
                                                onClick={() => setSelectedHeader(selectedHeader === header.name ? null : header.name)}
                                            >
                                                <td className="px-4 py-2.5">
                                                    <div className="flex items-center gap-2">
                              <span className="font-mono text-warning text-xs break-all">
                                {header.name}
                              </span>
                                                        {header.category && (
                                                            <span className={`text-[8px] px-1.5 py-0.5 rounded ${getCategoryColor(header.category)} text-muted-foreground`}>
                                  {getCategoryLabel(header.category)}
                                </span>
                                                        )}
                                                    </div>
                                                    {header.description && selectedHeader === header.name && (
                                                        <div className="mt-1 text-xs text-muted-foreground italic">
                                                            {header.description}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-4 py-2.5">
                            <span className="font-mono text-foreground/70 text-xs break-all">
                              {header.value}
                            </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-right">
                                                    <Button variant="outline" size="xs"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            copyHeader(header.name, header.value)
                                                        }}
                                                        
                                                    >
                                                        📋
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutHttpHeaders}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.requestHeaders}</span>
                        <br />{t.headersSentFromTheClient}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.responseHeaders}</span>
                        <br />{t.headersSentFromTheServer}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.generalInformation}</span>
                        <br />URL, {t.statusLabel}, {t.timingLabel}, {t.contentTypeLabel}
                    </div>
                </div>
            </Card>

        </div>
    )
}