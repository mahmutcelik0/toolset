"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"

type TimestampFormat = "unix" | "milliseconds" | "iso" | "utc" | "local" | "rfc3339" | "rfc2822"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface TimestampResult {
    unix: number
    milliseconds: number
    iso: string
    utc: string
    local: string
    rfc3339: string
    rfc2822: string
    date: Date
}

export default function TimestampGenerator({ t }: { t: Dictionary["components"]["time"] }) {
    const [currentTime, setCurrentTime] = useState<Date>(new Date())
    const [result, setResult] = useState<TimestampResult | null>(null)
    const [selectedFormat, setSelectedFormat] = useState<TimestampFormat>("unix")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.clickGenerateToCreateTimestamps
    })
    
    const [isLive, setIsLive] = useState<boolean>(true)
    const [timezoneOffset, setTimezoneOffset] = useState<number>(0)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Tüm timestamp formatlarını oluştur
    const generateTimestamps = useCallback((date: Date, offset: number): TimestampResult => {
        // Unix değeri saat diliminden bağımsızdır; yalnızca metin gösterimleri kayar
        const two = (n: number) => String(Math.floor(n)).padStart(2, "0")
        const suffix = (sep: string) => `${offset < 0 ? "-" : "+"}${two(Math.abs(offset) / 60)}${sep}${two(Math.abs(offset) % 60)}`
        const shifted = new Date(date.getTime() + offset * 60_000)
        const unix = Math.floor(date.getTime() / 1000)
        const milliseconds = date.getTime()
        const iso = offset === 0 ? date.toISOString() : shifted.toISOString().replace('Z', suffix(":"))
        const utc = date.toUTCString()
        const local = date.toLocaleString()

        // RFC 3339 (ISO 8601 with timezone)
        const rfc3339 = shifted.toISOString().replace('Z', suffix(":"))

        // RFC 2822
        const rfc2822 = shifted.toUTCString().replace('GMT', suffix(""))

        return {
            unix,
            milliseconds,
            iso,
            utc,
            local,
            rfc3339,
            rfc2822,
            date
        }
    }, [])

    // Ana oluşturma fonksiyonu
    const generate = useCallback(() => {
        const now = new Date()
        setCurrentTime(now)
        const timestamps = generateTimestamps(now, timezoneOffset)
        setResult(timestamps)
        setStatus({
            type: "ok",
            msg: t.timestampsGenerated,
            meta: `Unix: ${timestamps.unix}`
        })
    }, [timezoneOffset, generateTimestamps, t])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            generate()
        }
    }, [generate])

    // Live update
    useEffect(() => {
        if (isLive) {
            intervalRef.current = setInterval(() => {
                generate()
            }, 1000)
        } else {
            if (intervalRef.current) {
                clearInterval(intervalRef.current)
                intervalRef.current = undefined
            }
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current)
                intervalRef.current = undefined
            }
        }
    }, [isLive, generate])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = (text: string | number) => {
        navigator.clipboard.writeText(String(text)).then(() => showToast(t.copied))
    }

    // Tümünü kopyala
    const copyAll = () => {
        if (!result) {
            showToast(t.nothingToCopy)
            return
        }
        const text = `
Unix: ${result.unix}
${t.millisecondsLabel}: ${result.milliseconds}
ISO: ${result.iso}
UTC: ${result.utc}
${t.localLabel}: ${result.local}
RFC 3339: ${result.rfc3339}
RFC 2822: ${result.rfc2822}
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast(t.allCopied))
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

    // Format display
    const formatDisplay: Record<TimestampFormat, { label: string; description: string; icon: string }> = {
        unix: { label: "Unix", description: t.inSeconds, icon: "⏱️" },
        milliseconds: { label: t.millisecondsLabel, description: t.inMilliseconds, icon: "⏱️" },
        iso: { label: "ISO 8601", description: "YYYY-MM-DDTHH:mm:ss.sssZ", icon: "📅" },
        utc: { label: "UTC", description: t.gmtTime, icon: "🌍" },
        local: { label: t.localLabel, description: t.localTime, icon: "🏠" },
        rfc3339: { label: "RFC 3339", description: "YYYY-MM-DDTHH:mm:ss+00:00", icon: "📄" },
        rfc2822: { label: "RFC 2822", description: "Day, DD Mon YYYY HH:mm:ss +0000", icon: "📧" },
    }

    // Format seçenekleri
    const formatOptions: { value: TimestampFormat; label: string; icon: string }[] = [
        { value: "unix", label: "Unix", icon: "⏱️" },
        { value: "milliseconds", label: t.millisecondsLabel, icon: "⏱️" },
        { value: "iso", label: "ISO 8601", icon: "📅" },
        { value: "utc", label: "UTC", icon: "🌍" },
        { value: "local", label: t.localLabel, icon: "🏠" },
        { value: "rfc3339", label: "RFC 3339", icon: "📄" },
        { value: "rfc2822", label: "RFC 2822", icon: "📧" },
    ]

    // Format value'yu al
    const getFormatValue = (format: TimestampFormat): string | number => {
        if (!result) return ""
        switch (format) {
            case "unix": return result.unix
            case "milliseconds": return result.milliseconds
            case "iso": return result.iso
            case "utc": return result.utc
            case "local": return result.local
            case "rfc3339": return result.rfc3339
            case "rfc2822": return result.rfc2822
            default: return ""
        }
    }

    // Zaman dilimi seçenekleri
    const timezoneOptions = [
        { value: -720, label: "UTC-12:00" },
        { value: -660, label: "UTC-11:00" },
        { value: -600, label: "UTC-10:00" },
        { value: -540, label: "UTC-09:00" },
        { value: -480, label: "UTC-08:00" },
        { value: -420, label: "UTC-07:00" },
        { value: -360, label: "UTC-06:00" },
        { value: -300, label: "UTC-05:00" },
        { value: -240, label: "UTC-04:00" },
        { value: -180, label: "UTC-03:00" },
        { value: -120, label: "UTC-02:00" },
        { value: -60, label: "UTC-01:00" },
        { value: 0, label: "UTC±00:00" },
        { value: 60, label: "UTC+01:00" },
        { value: 120, label: "UTC+02:00" },
        { value: 180, label: "UTC+03:00" },
        { value: 240, label: "UTC+04:00" },
        { value: 300, label: "UTC+05:00" },
        { value: 330, label: "UTC+05:30" },
        { value: 360, label: "UTC+06:00" },
        { value: 420, label: "UTC+07:00" },
        { value: 480, label: "UTC+08:00" },
        { value: 540, label: "UTC+09:00" },
        { value: 600, label: "UTC+10:00" },
        { value: 660, label: "UTC+11:00" },
        { value: 720, label: "UTC+12:00" },
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={generate}
                    
                >
                    {t.generate}
                </Button>
                <Button variant={isLive ? "secondary" : "outline"}
                    onClick={() => setIsLive(!isLive)}
                    
                >
                    {isLive ? t.live : t.live2}
                </Button>
                <Button variant="outline"
                    onClick={copyAll}
                    
                >
                    {t.copyAll}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />

                {/* Timezone Selector */}
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.timeZone}</label>
                    <NativeSelect
                        value={timezoneOffset}
                        onChange={(e) => setTimezoneOffset(parseInt(e.target.value))}
                        
                    >
                        {timezoneOptions.map((tz) => (
                            <NativeSelectOption key={tz.value} value={tz.value}>{tz.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </div>
            </div>

            {/* Format Selector */}
            <div className="flex flex-wrap gap-1.5">
                {formatOptions.map((opt) => (
                    <Button variant={selectedFormat === opt.value ? "secondary" : "outline"} size="xs"
                        key={opt.value}
                        onClick={() => setSelectedFormat(opt.value)}
                        
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Main Result Card */}
            {result && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {formatDisplay[selectedFormat].icon} {formatDisplay[selectedFormat].label}
            </span>
                        <div className="flex gap-1">
                            <span className="text-xs text-muted-foreground/80">{formatDisplay[selectedFormat].description}</span>
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult(getFormatValue(selectedFormat))}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="p-4 font-mono text-lg text-warning break-all">
                        {String(getFormatValue(selectedFormat))}
                    </div>
                </Card>
            )}

            {/* All Formats */}
            {result && (
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.allFormats}</span>
                    </div>
                    <div className="p-4 space-y-2 text-sm">
                        {formatOptions.map((opt) => {
                            const value = getFormatValue(opt.value)
                            const displayValue = typeof value === 'number' ? value.toString() : value
                            return (
                                <div key={opt.value} className="flex items-center justify-between py-1 border-b border-border last:border-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-muted-foreground">{opt.icon}</span>
                                        <span className="text-muted-foreground font-medium">{opt.label}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                    <span className="text-foreground/70 font-mono text-xs truncate max-w-[200px] md:max-w-xs">
                      {displayValue || "-"}
                    </span>
                                        <Button variant="outline" size="xs"
                                            onClick={() => copyResult(value)}
                                            className="shrink-0"
                                        >
                                            📋
                                        </Button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            )}

            {/* Current Time Display */}
            {result && (
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.currentTime}</span>
                    </div>
                    <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                        <div className="flex justify-between py-1 border-b border-border">
                            <span className="text-muted-foreground">{t.date}</span>
                            <span className="text-foreground/70 font-mono">{result.date.toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-border">
                            <span className="text-muted-foreground">{t.hour}</span>
                            <span className="text-foreground/70 font-mono">{result.date.toLocaleTimeString()}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-border">
                            <span className="text-muted-foreground">{t.timeZone2}</span>
                            <span className="text-foreground/70 font-mono">
                {timezoneOffset === 0 ? 'UTC' : `UTC${timezoneOffset > 0 ? '+' : ''}${timezoneOffset / 60}`}
              </span>
                        </div>
                    </div>
                </Card>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.timestampFormats}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">⏱️ Unix</span>
                        <br />{t.secondsSinceJanuary11970}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">⏱️ {t.millisecondsLabel}</span>
                        <br />{t.millisecondsSinceJanuary11970}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📅 ISO 8601</span>
                        <br />YYYY-MM-DDTHH:mm:ss.sssZ
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🌍 {t.utcLocalLabel}</span>
                        <br />{t.coordinatedUniversalTimeLocalTime}
                    </div>
                </div>
            </Card>

        </div>
    )
}