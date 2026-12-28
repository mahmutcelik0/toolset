"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { signHmacJwt } from "@/lib/jwt"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"

const SAMPLE_HEADER = `{
  "alg": "HS256",
  "typ": "JWT"
}`

const SAMPLE_PAYLOAD = `{
  "sub": "1234567890",
  "name": "John Smith",
  "iat": 1516239022,
  "exp": 1893456000,
  "email": "john@example.com",
  "roles": ["user", "admin"]
}`

const SAMPLE_SECRET = "my-secret-key"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface JwtResult {
    token: string
    header: Record<string, unknown>
    payload: Record<string, unknown>
    signature: string
}

export default function JwtEncoder({ t }: { t: Dictionary["components"]["jwt"] }) {
    const [header, setHeader] = useState<string>(SAMPLE_HEADER)
    const [payload, setPayload] = useState<string>(SAMPLE_PAYLOAD)
    const [secret, setSecret] = useState<string>(SAMPLE_SECRET)
    const [algorithm, setAlgorithm] = useState<string>("HS256")
    const [result, setResult] = useState<JwtResult | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.jwtEncodeHint
    })
    
    const [showRaw, setShowRaw] = useState<boolean>(false)

    // UTF-8 string'i ArrayBuffer'a çevir (btoa için)
    const utf8ToBinary = (str: string): string => {
        const encoder = new TextEncoder()
        const bytes = encoder.encode(str)
        let binary = ''
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i])
        }
        return binary
    }

    // Base64 URL encode (UTF-8 desteği ile)
    const base64UrlEncode = (str: string): string => {
        // UTF-8'den binary'e çevir, sonra btoa
        const binary = utf8ToBinary(str)
        const base64 = btoa(binary)
        return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    }

    // Base64 URL decode (UTF-8 desteği ile)
    const base64UrlDecode = (str: string): string => {
        let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
        while (base64.length % 4) {
            base64 += '='
        }
        const binary = atob(base64)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i)
        }
        const decoder = new TextDecoder()
        return decoder.decode(bytes)
    }

    // JWT Encode
    const encodeJwt = useCallback(async (hdr: string, pld: string, sec: string, alg: string) => {
        if (!hdr.trim() || !pld.trim() || !sec.trim()) {
            setResult(null)
            setStatus({
                type: "idle",
                msg: t.jwtMissing
            })
            return
        }

        try {
            const headerObj = JSON.parse(hdr)
            const payloadObj = JSON.parse(pld)

            headerObj.alg = alg
            headerObj.typ = "JWT"

            const headerStr = JSON.stringify(headerObj)
            const payloadStr = JSON.stringify(payloadObj)

            // Base64 URL encode (UTF-8 desteği ile)
            const headerB64 = base64UrlEncode(headerStr)
            const payloadB64 = base64UrlEncode(payloadStr)

            const signature = await signHmacJwt(`${headerB64}.${payloadB64}`, sec, alg)
            const token = `${headerB64}.${payloadB64}.${signature}`

            setResult({
                token,
                header: headerObj,
                payload: payloadObj,
                signature
            })

            setStatus({
                type: "ok",
                msg: t.jwtEncoded,
                meta: format(t.chars, { count: token.length })
            })
        } catch (e) {
            const error = e as Error
            setResult(null)
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [t])

    const onHeaderChange = useCallback((val: string) => {
        setHeader(val)
    }, [])

    const onPayloadChange = useCallback((val: string) => {
        setPayload(val)
    }, [])

    const onSecretChange = useCallback((val: string) => {
        setSecret(val)
    }, [])

    const isFirstRender = useRef(true)
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            encodeJwt(SAMPLE_HEADER, SAMPLE_PAYLOAD, SAMPLE_SECRET, algorithm)
        }
    }, [encodeJwt, algorithm])

    const doClear = () => {
        setHeader("")
        setPayload("")
        setSecret("")
        setResult(null)
        setStatus({
            type: "idle",
            msg: t.jwtMissing
        })
    }

    const doLoadSample = () => {
        setHeader(SAMPLE_HEADER)
        setPayload(SAMPLE_PAYLOAD)
        setSecret(SAMPLE_SECRET)
        encodeJwt(SAMPLE_HEADER, SAMPLE_PAYLOAD, SAMPLE_SECRET, algorithm)
    }

    const showToast = (msg: string) => toast.add({ title: msg })

    const copyOutput = (type: "token" | "header" | "payload" | "full") => {
        if (!result) {
            showToast(t.nothingToCopy)
            return
        }

        let text = ""
        if (type === "token") {
            text = result.token
        } else if (type === "header") {
            text = JSON.stringify(result.header, null, 2)
        } else if (type === "payload") {
            text = JSON.stringify(result.payload, null, 2)
        } else {
            text = JSON.stringify(result, null, 2)
        }

        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    const onAlgorithmChange = useCallback((alg: string) => {
        setAlgorithm(alg)
        encodeJwt(header, payload, secret, alg)
    }, [header, payload, secret, encodeJwt])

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

    const algorithms = ["HS256", "HS384", "HS512"]

    return (
        <div className="space-y-4">
            {/* Algorithm Selector */}
            <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs text-muted-foreground">{t.algorithm}</span>
                {algorithms.map((alg) => (
                    <Button variant={algorithm === alg ? "secondary" : "outline"} size="xs"
                        key={alg}
                        onClick={() => onAlgorithmChange(alg)}
                        className="font-mono"
                    >
                        {alg}
                    </Button>
                ))}
                <span className="text-xs text-muted-foreground/80 ml-2">(HMAC with SHA)</span>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => encodeJwt(header, payload, secret, algorithm)}
                    
                >
                    {t.encode}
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

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headerLabel}</span>
                        <span className="text-xs text-muted-foreground/80">alg, typ</span>
                    </CardHeader>
                    <Textarea
                        value={header}
                        onChange={(e) => onHeaderChange(e.target.value)}
                        placeholder='{ "alg": "HS256", "typ": "JWT" }'
                        spellCheck={false}
                        className="flex-1 min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.payloadLabel}</span>
                        <span className="text-xs text-muted-foreground/80">{t.claimsLabel}</span>
                    </CardHeader>
                    <Textarea
                        value={payload}
                        onChange={(e) => onPayloadChange(e.target.value)}
                        placeholder='{ "sub": "123", "name": "John" }'
                        spellCheck={false}
                        className="flex-1 min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Secret */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.secretKeyLabel}</span>
                    <span className="text-xs text-muted-foreground/80">{t.hmacSecretLabel}</span>
                </CardHeader>
                <Input
                    type="text"
                    value={secret}
                    onChange={(e) => onSecretChange(e.target.value)}
                    placeholder="my-secret-key"
                    className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Output */}
            {result && (
                <>
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.generatedJwt}</span>
                            <div className="flex gap-1">
                                <Button variant="outline" size="xs"
                                    onClick={() => copyOutput("token")}
                                    
                                >
                                    {t.copy}
                                </Button>
                            </div>
                        </CardHeader>
                        <div className="p-4 font-mono text-sm text-foreground/80 break-all overflow-auto max-h-32">
                            {result.token}
                        </div>
                    </Card>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.headerLabel}</span>
                            </div>
                            <div className="p-3 font-mono text-xs text-muted-foreground break-all max-h-16 overflow-auto">
                                {result.token.split('.')[0]}
                            </div>
                        </Card>
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.payloadLabel}</span>
                            </div>
                            <div className="p-3 font-mono text-xs text-muted-foreground break-all max-h-16 overflow-auto">
                                {result.token.split('.')[1]}
                            </div>
                        </Card>
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.signatureLabel}</span>
                            </div>
                            <div className="p-3 font-mono text-xs text-muted-foreground break-all max-h-16 overflow-auto">
                                {result.token.split('.')[2]}
                            </div>
                        </Card>
                    </div>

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
                                {result.token}
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* JWT Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.jwtStructure}</span>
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