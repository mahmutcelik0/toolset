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
    type: "idle" | "ok" | "warning" | "error"
    msg: string
    meta?: string
}

interface ExpiryInfo {
    isValid: boolean
    isExpired: boolean
    isExpiringSoon: boolean
    iat: number | null
    exp: number | null
    iatDate: Date | null
    expDate: Date | null
    remainingTime: number | null // milliseconds
    remainingText: string
    percentage: number
    payload: Record<string, unknown> | null
    error?: string
}

const formatTime = (ms: number, expiredLabel: string): string => {
    if (ms < 0) return expiredLabel

    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) {
        return `${days}d ${hours % 24}h ${minutes % 60}m`
    }
    if (hours > 0) {
        return `${hours}h ${minutes % 60}m ${seconds % 60}s`
    }
    if (minutes > 0) {
        return `${minutes}m ${seconds % 60}s`
    }
    return `${seconds}s`
}

export default function JwtExpiryChecker({ t }: { t: Dictionary["components"]["jwt"] }) {
    const [input, setInput] = useState<string>(SAMPLE_JWT)
    const [info, setInfo] = useState<ExpiryInfo | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.expiryHint
    })
    
    const [autoRefresh, setAutoRefresh] = useState<boolean>(false)
    const [timeLeft, setTimeLeft] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const refreshInterval = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const isFirstRender = useRef(true)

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

    // JWT Expiry Kontrolü
    const checkExpiry = useCallback((token: string) => {
        if (!token.trim()) {
            setInfo(null)
            setStatus({
                type: "idle",
                msg: t.enterJwt
            })
            return
        }

        try {
            const parts = token.split('.')

            if (parts.length !== 3) {
                setInfo(null)
                setStatus({
                    type: "error",
                    msg: t.badJwt
                })
                return
            }

            const [, payloadB64] = parts
            const payloadStr = base64UrlDecode(payloadB64)
            const payload = JSON.parse(payloadStr)

            const iat = payload.iat ? Number(payload.iat) : null
            const exp = payload.exp ? Number(payload.exp) : null
            const now = Math.floor(Date.now() / 1000)

            // Validasyonlar
            const isValid = true // Format olarak geçerli
            const isExpired = exp !== null && now > exp
            const isExpiringSoon = exp !== null && (exp - now) < 86400 // 24 saat

            let iatDate = null
            let expDate = null
            let remainingTime = null
            let percentage = 0

            if (iat) {
                iatDate = new Date(iat * 1000)
            }

            if (exp) {
                expDate = new Date(exp * 1000)
                remainingTime = (exp - now) * 1000
                // Süre yüzdesi (0-100 arası)
                const total = exp - (iat || exp - 3600)
                const elapsed = now - (iat || exp - 3600)
                percentage = Math.min(100, Math.max(0, (elapsed / total) * 100))
            }

            const remainingText = remainingTime !== null
                ? formatTime(remainingTime, t.expired)
                : t.unknown

            // Status mesajını ayarla
            let statusType: "ok" | "warning" | "error" = "ok"
            let statusMsg = ""

            if (isExpired) {
                statusType = "error"
                statusMsg = t.tokenExpired
            } else if (isExpiringSoon) {
                statusType = "warning"
                statusMsg = t.tokenExpiringSoon
            } else {
                statusType = "ok"
                statusMsg = t.tokenValid
            }

            setInfo({
                isValid,
                isExpired,
                isExpiringSoon,
                iat,
                exp,
                iatDate,
                expDate,
                remainingTime,
                remainingText,
                percentage,
                payload
            })

            setStatus({
                type: statusType,
                msg: statusMsg,
                meta: exp ? format(t.expiresAt, { date: expDate?.toLocaleString() ?? '' }) : t.noExpiry
            })

        } catch (e) {
            const error = e as Error
            setInfo(null)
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
        debounce.current = setTimeout(() => checkExpiry(val), 300)
    }, [checkExpiry])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            checkExpiry(SAMPLE_JWT)
        }
    }, [checkExpiry])

    // Auto refresh
    useEffect(() => {
        if (autoRefresh && info) {
            refreshInterval.current = setInterval(() => {
                checkExpiry(input)
            }, 5000) // Her 5 saniyede bir yenile
        } else {
            if (refreshInterval.current) {
                clearInterval(refreshInterval.current)
                refreshInterval.current = undefined
            }
        }

        return () => {
            if (refreshInterval.current) {
                clearInterval(refreshInterval.current)
            }
        }
    }, [autoRefresh, input, info, checkExpiry])

    // Temizle
    const doClear = () => {
        setInput("")
        setInfo(null)
        setStatus({
            type: "idle",
            msg: t.enterJwt
        })
        setTimeLeft("")
        if (refreshInterval.current) {
            clearInterval(refreshInterval.current)
            refreshInterval.current = undefined
        }
        setAutoRefresh(false)
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_JWT)
        checkExpiry(SAMPLE_JWT)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!info) {
            showToast(t.noResult)
            return
        }
        const text = JSON.stringify(info, null, 2)
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            checkExpiry(text)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-success"
        if (status.type === "warning") return "bg-warning"
        if (status.type === "error") return "bg-destructive"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-success"
        if (status.type === "warning") return "text-warning"
        if (status.type === "error") return "text-destructive"
        return "text-muted-foreground"
    }

    // Progress bar rengi
    const getProgressColor = () => {
        if (!info) return "bg-foreground/20"
        if (info.isExpired) return "bg-destructive"
        if (info.isExpiringSoon) return "bg-warning"
        return "bg-success"
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => checkExpiry(input)}
                    
                >
                    {t.check}
                </Button>
                <Button variant={autoRefresh ? "secondary" : "outline"}
                    onClick={() => {
                        setAutoRefresh(!autoRefresh)
                        if (!autoRefresh) {
                            showToast(t.autoRefreshOn)
                        } else {
                            showToast(t.autoRefreshOff)
                        }
                    }}
                    
                >
                    {autoRefresh ? t.autoRefreshStop : t.autoRefreshStart}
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
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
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

            {/* Results */}
            {info && (
                <>
                    {/* Status Card */}
                    <div className={`p-4 rounded-xl border ${
                        info.isExpired
                            ? "bg-destructive/10 border-destructive/30"
                            : info.isExpiringSoon
                                ? "bg-warning/10 border-warning/30"
                                : "bg-success/10 border-success/30"
                    }`}>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <div className={`text-lg font-semibold ${
                                    info.isExpired
                                        ? "text-destructive"
                                        : info.isExpiringSoon
                                            ? "text-warning"
                                            : "text-success"
                                }`}>
                                    {info.isExpired ? t.badgeExpired : info.isExpiringSoon ? t.badgeSoon : t.badgeValid}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">
                                    {info.expDate ? format(t.expiresAt, { date: info.expDate.toLocaleString() }) : t.noExpiryDate}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-bold text-foreground">
                                    {info.remainingText}
                                </div>
                                <div className="text-xs text-muted-foreground/80">{t.remaining}</div>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{t.issued}</span>
                            <span>{info.percentage.toFixed(1)}%</span>
                            <span>{t.expires}</span>
                        </div>
                        <div className="w-full h-2 bg-foreground/10 rounded-full overflow-hidden">
                            <div
                                className={`h-full transition-all duration-500 ${getProgressColor()}`}
                                style={{ width: `${Math.min(100, info.percentage)}%` }}
                            />
                        </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground/80">{t.issuedAtIat}</div>
                            <div className="text-sm font-mono text-foreground/80 mt-1">
                                {info.iatDate ? info.iatDate.toLocaleString() : t.none}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground/80">{t.expiresAtExp}</div>
                            <div className="text-sm font-mono text-foreground/80 mt-1">
                                {info.expDate ? info.expDate.toLocaleString() : t.none}
                            </div>
                        </div>
                    </div>

                    {/* Timestamps */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3">
                            <div className="text-xs text-muted-foreground/80">Unix (iat)</div>
                            <div className="text-sm font-mono text-muted-foreground mt-1">
                                {info.iat !== null ? info.iat : "❌"}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3">
                            <div className="text-xs text-muted-foreground/80">Unix (exp)</div>
                            <div className="text-sm font-mono text-muted-foreground mt-1">
                                {info.exp !== null ? info.exp : "❌"}
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3">
                            <div className="text-xs text-muted-foreground/80">{t.status}</div>
                            <div className="text-sm font-mono mt-1">
                <span className={info.isExpired ? "text-destructive" : "text-success"}>
                  {info.isExpired ? t.expired : t.valid}
                </span>
                            </div>
                        </div>
                    </div>

                    {/* Payload Preview */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.payloadLabel}</span>
                            <span className="text-xs text-muted-foreground/80">{t.containsExpIat}</span>
                        </CardHeader>
                        <div className="p-4 font-mono text-xs text-muted-foreground overflow-auto max-h-32">
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(info.payload, null, 2)}
              </pre>
                        </div>
                    </Card>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.expiryInfo}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">iat</span>
                        <br />{t.iatDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">exp</span>
                        <br />{t.expDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.autoRefresh}</span>
                        <br />{t.autoRefreshDesc}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.expiringSoon}</span>
                        <br />{t.expiringSoonDesc}
                    </div>
                </div>
            </Card>

        </div>
    )
}