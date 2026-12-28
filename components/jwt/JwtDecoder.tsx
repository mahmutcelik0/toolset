"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_JWT = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gU21pdGgiLCJpYXQiOjE1MTYyMzkwMjIsImV4cCI6MTg5MzQ1NjAwMCwiZW1haWwiOiJqb2huQGV4YW1wbGUuY29tIiwicm9sZXMiOlsidXNlciIsImFkbWluIl19.EEAE2351fD3eDCkosHWg-WccVus2E_2gK7v-t5QQxFA`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface JwtPayload {
    header: Record<string, unknown>
    payload: Record<string, unknown>
    signature: string
    isValid: boolean
    error?: string
}

export default function JwtDecoder({ t }: { t: Dictionary["components"]["jwt"] }) {
    const [input, setInput] = useState<string>(SAMPLE_JWT)
    const [output, setOutput] = useState<JwtPayload | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "ok",
        msg: t.jwtDecoded,
        meta: t.threeParts
    })
    
    const [showRaw, setShowRaw] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Base64 URL decode
    const base64UrlDecode = (str: string): string => {
        let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
        while (base64.length % 4) {
            base64 += '='
        }
        try {
            const decoded = atob(base64)
            return decodeURIComponent(
                decoded.split('').map(c => {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
                }).join('')
            )
        } catch {
            return atob(base64)
        }
    }

    // JWT Decode
    const decodeJwt = useCallback((token: string) => {
        if (!token.trim()) {
            setOutput(null)
            setStatus({
                type: "idle",
                msg: t.enterJwt
            })
            return
        }

        try {
            const parts = token.split('.')

            if (parts.length !== 3) {
                setOutput(null)
                setStatus({
                    type: "error",
                    msg: t.badJwt
                })
                return
            }

            const [headerB64, payloadB64, signature] = parts

            // Header'ı decode et
            let header: Record<string, unknown> = {}
            try {
                const headerStr = base64UrlDecode(headerB64)
                header = JSON.parse(headerStr)
            } catch {
                throw new Error(t.headerError)
            }

            // Payload'ı decode et
            let payload: Record<string, unknown> = {}
            try {
                const payloadStr = base64UrlDecode(payloadB64)
                payload = JSON.parse(payloadStr)
            } catch {
                throw new Error(t.payloadError)
            }

            // Signature kontrolü (sadece format kontrolü)
            const isValid = signature.length > 0

            setOutput({
                header,
                payload,
                signature,
                isValid
            })

            // Token bilgileri
            const info: string[] = []
            if (payload.iat) {
                const date = new Date((payload.iat as number) * 1000)
                info.push(format(t.issuedAt, { date: date.toLocaleString() }))
            }
            if (payload.exp) {
                const date = new Date((payload.exp as number) * 1000)
                const now = new Date()
                const expired = now > date
                info.push(format(t.expiresAtState, { date: date.toLocaleString(), state: expired ? t.expired : t.valid }))
            }
            if (payload.sub) {
                info.push(format(t.subject, { value: String(payload.sub) }))
            }
            if (payload.email) {
                info.push(format(t.email, { value: String(payload.email) }))
            }

            setStatus({
                type: "ok",
                msg: t.jwtDecoded,
                meta: info.join(' · ') || format(t.parts, { count: parts.length })
            })
        } catch (e) {
            const error = e as Error
            setOutput(null)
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
        debounce.current = setTimeout(() => decodeJwt(val), 300)
    }, [decodeJwt])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            decodeJwt(SAMPLE_JWT)
        }
    }, [decodeJwt])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput(null)
        setStatus({
            type: "idle",
            msg: t.enterJwt
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_JWT)
        decodeJwt(SAMPLE_JWT)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = (type: "header" | "payload" | "full") => {
        if (!output) {
            showToast(t.nothingToCopy)
            return
        }

        let text = ""
        if (type === "header") {
            text = JSON.stringify(output.header, null, 2)
        } else if (type === "payload") {
            text = JSON.stringify(output.payload, null, 2)
        } else {
            text = JSON.stringify(output, null, 2)
        }

        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            decodeJwt(text)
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

    // JSON highlight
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

    // Token info
    const getTokenInfo = () => {
        if (!output) return null

        const info: { label: string; value: string; color?: string }[] = []

        if (output.payload.iat) {
            const date = new Date((output.payload.iat as number) * 1000)
            info.push({ label: t.issuedAtIat, value: date.toLocaleString() })
        }
        if (output.payload.exp) {
            const date = new Date((output.payload.exp as number) * 1000)
            const now = new Date()
            const expired = now > date
            info.push({
                label: t.expiresAtExp,
                value: date.toLocaleString(),
                color: expired ? "text-destructive" : "text-success"
            })
        }
        if (output.payload.sub) {
            info.push({ label: t.subjectSub, value: output.payload.sub as string })
        }
        if (output.payload.email) {
            info.push({ label: t.emailClaim, value: output.payload.email as string })
        }
        if (output.payload.name) {
            info.push({ label: t.nameClaim, value: output.payload.name as string })
        }

        return info
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => decodeJwt(input)}
                    
                >
                    {t.decode}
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
                <Button variant={showRaw ? "secondary" : "outline"}
                    onClick={() => setShowRaw(!showRaw)}
                    
                >
                    {showRaw ? t.visual : t.raw}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Input */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.tokenLabel}</span>
                    <Button variant="outline" size="xs"
                        onClick={handlePaste}
                        
                    >
                        {t.paste}
                    </Button>
                </CardHeader>
                <Textarea
                    value={input}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    spellCheck={false}
                    className="w-full min-h-20 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Output */}
            {output && (
                <>
                    {/* Token Info */}
                    {getTokenInfo() && getTokenInfo()!.length > 0 && (
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.tokenInfo}</span>
                            </div>
                            <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                                {getTokenInfo()!.map((item, i) => (
                                    <div key={i} className="flex flex-col">
                                        <span className="text-xs text-muted-foreground/80">{item.label}</span>
                                        <span className={`font-mono ${item.color || 'text-foreground/80'}`}>{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}

                    {/* Header */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headerLabel}</span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="xs"
                                    onClick={() => copyOutput("header")}
                                    
                                >
                                    {t.copy}
                                </Button>
                            </div>
                        </CardHeader>
                        <div className="p-4 font-mono text-sm leading-relaxed overflow-auto max-h-48">
              <pre
                  className="whitespace-pre-wrap break-all"
                  dangerouslySetInnerHTML={{ __html: highlightJson(JSON.stringify(output.header, null, 2)) }}
              />
                        </div>
                    </Card>

                    {/* Payload */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.payloadLabel}</span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="xs"
                                    onClick={() => copyOutput("payload")}
                                    
                                >
                                    {t.copy}
                                </Button>
                            </div>
                        </CardHeader>
                        <div className="p-4 font-mono text-sm leading-relaxed overflow-auto max-h-64">
              <pre
                  className="whitespace-pre-wrap break-all"
                  dangerouslySetInnerHTML={{ __html: highlightJson(JSON.stringify(output.payload, null, 2)) }}
              />
                        </div>
                    </Card>

                    {/* Signature */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.signatureLabel}</span>
                            <div className="flex gap-1">
                <span className={`text-xs ${output.isValid ? 'text-success' : 'text-destructive'}`}>
                  {output.isValid ? t.valid : t.invalid}
                </span>
                            </div>
                        </CardHeader>
                        <div className="p-4 font-mono text-sm text-muted-foreground break-all">
                            {output.signature}
                        </div>
                    </Card>

                    {/* Full (raw) */}
                    {showRaw && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.fullToken}</span>
                                <div className="flex gap-1">
                                    <Button variant="outline" size="xs"
                                        onClick={() => copyOutput("full")}
                                        
                                    >
                                        {t.copy}
                                    </Button>
                                </div>
                            </CardHeader>
                            <div className="p-4 font-mono text-xs text-muted-foreground break-all overflow-auto max-h-32">
                                {input}
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* JWT Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.whatIsJwt}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.headerLabel}</span>
                        <br />{t.headerDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.payloadLabel}</span>
                        <br />{t.payloadDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.signatureLabel}</span>
                        <br />{t.signatureDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}