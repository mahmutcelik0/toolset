"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { toLocalInputValue, weekdayName } from "@/lib/date"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

const SAMPLE_TIMESTAMP = Math.floor(Date.now() / 1000)
const SAMPLE_DATE = toLocalInputValue(new Date())

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface TimestampInfo {
    timestamp: number
    date: Date
    iso: string
    local: string
    utc: string
    relative: string
    dayOfWeek: string
    dayOfYear: number
    weekNumber: number
    isLeapYear: boolean
    timezone: string
}

export default function UnixTimestampConverter({ t }: { t: Dictionary["components"]["time"] }) {
    const [timestampInput, setTimestampInput] = useState<string>(String(SAMPLE_TIMESTAMP))
    const [dateInput, setDateInput] = useState<string>(SAMPLE_DATE)
    const [mode, setMode] = useState<"timestamp-to-date" | "date-to-timestamp">("timestamp-to-date")
    const [result, setResult] = useState<TimestampInfo | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterAUnixTimestampOr
    })
    
    const [isLive, setIsLive] = useState<boolean>(false)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Timestamp'ten tarih oluştur
    const timestampToDate = useCallback((ts: number): TimestampInfo | null => {
        if (isNaN(ts) || ts < 0) {
            return null
        }

        const date = new Date(ts * 1000)

        // Geçerli tarih kontrolü
        if (isNaN(date.getTime())) {
            return null
        }

        // Hafta numarası
        const startOfYear = new Date(date.getFullYear(), 0, 1)
        const diff = (date.getTime() - startOfYear.getTime() + (startOfYear.getTimezoneOffset() - date.getTimezoneOffset()) * 60000)
        const weekNumber = Math.ceil((diff / 86400000 + startOfYear.getDay() + 1) / 7)

        // Yılın günü
        const startOfYear2 = new Date(date.getFullYear(), 0, 0)
        const diff2 = date.getTime() - startOfYear2.getTime()
        const dayOfYear = Math.floor(diff2 / 86400000)

        // Relative time
        const now = Date.now()
        const diffMs = date.getTime() - now
        const diffSeconds = Math.floor(diffMs / 1000)
        const diffMinutes = Math.floor(Math.abs(diffSeconds) / 60)
        const diffHours = Math.floor(Math.abs(diffSeconds) / 3600)
        const diffDays = Math.floor(Math.abs(diffSeconds) / 86400)
        const diffWeeks = Math.floor(Math.abs(diffSeconds) / 604800)
        const diffMonths = Math.floor(Math.abs(diffSeconds) / 2592000)
        const diffYears = Math.floor(Math.abs(diffSeconds) / 31536000)

        const isFuture = diffMs > 0
        const rtf = new Intl.RelativeTimeFormat(t.dateLocale, { numeric: "always" })
        const ago = (value: number, unit: Intl.RelativeTimeFormatUnit) => rtf.format(isFuture ? value : -value, unit)

        const relative = Math.abs(diffSeconds) < 60 ? t.justNow
            : diffMinutes < 60 ? ago(diffMinutes, "minute")
                : diffHours < 24 ? ago(diffHours, "hour")
                    : diffDays < 7 ? ago(diffDays, "day")
                        : diffWeeks < 4 ? ago(diffWeeks, "week")
                            : diffMonths < 12 ? ago(diffMonths, "month")
                                : ago(diffYears, "year")

        return {
            timestamp: ts,
            date,
            iso: date.toISOString(),
            local: date.toLocaleString(t.dateLocale),
            utc: date.toUTCString(),
            relative,
            dayOfWeek: weekdayName(t.dateLocale, date.getDay()),
            dayOfYear,
            weekNumber,
            isLeapYear: (date.getFullYear() % 4 === 0 && date.getFullYear() % 100 !== 0) || (date.getFullYear() % 400 === 0),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
    }, [t])

    // Tarihten timestamp oluştur
    const dateToTimestamp = useCallback((dateStr: string): number | null => {
        const date = new Date(dateStr)
        if (isNaN(date.getTime())) {
            return null
        }
        return Math.floor(date.getTime() / 1000)
    }, [])

    // Ana dönüşüm fonksiyonu
    const convert = useCallback((mode: "timestamp-to-date" | "date-to-timestamp", tsInput: string, dateInput: string) => {
        if (mode === "timestamp-to-date") {
            const ts = parseInt(tsInput)
            if (isNaN(ts) || ts < 0) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: t.invalidTimestampEnterAPositive
                })
                return
            }

            const info = timestampToDate(ts)
            if (!info) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: t.invalidTimestamp
                })
                return
            }

            setResult(info)
            setStatus({
                type: "ok",
                msg: t.timestampConverted,
                meta: info.local
            })
        } else {
            if (!dateInput) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: t.pickADate
                })
                return
            }

            const ts = dateToTimestamp(dateInput)
            if (ts === null) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: t.invalidDate
                })
                return
            }

            const info = timestampToDate(ts)
            if (!info) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: t.invalidDate
                })
                return
            }

            setResult(info)
            setTimestampInput(String(ts))
            setStatus({
                type: "ok",
                msg: t.dateConvertedToTimestamp,
                meta: `${ts}`
            })
        }
    }, [timestampToDate, dateToTimestamp, t])

    // Input değişiklikleri
    const onTimestampChange = useCallback((val: string) => {
        setIsLive(false)
        setTimestampInput(val)
        if (mode === "timestamp-to-date") {
            convert("timestamp-to-date", val, dateInput)
        }
    }, [mode, dateInput, convert])

    const onDateChange = useCallback((val: string) => {
        setIsLive(false)
        setDateInput(val)
        if (mode === "date-to-timestamp") {
            convert("date-to-timestamp", timestampInput, val)
        }
    }, [mode, timestampInput, convert])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: "timestamp-to-date" | "date-to-timestamp") => {
        setMode(newMode)
        if (newMode === "timestamp-to-date") {
            convert("timestamp-to-date", timestampInput, dateInput)
        } else {
            convert("date-to-timestamp", timestampInput, dateInput)
        }
    }, [timestampInput, dateInput, convert])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convert("timestamp-to-date", String(SAMPLE_TIMESTAMP), SAMPLE_DATE)
        }
    }, [convert])

    // Live update
    useEffect(() => {
        if (isLive) {
            intervalRef.current = setInterval(() => {
                const now = Math.floor(Date.now() / 1000)
                setTimestampInput(String(now))
                if (mode === "timestamp-to-date") {
                    convert("timestamp-to-date", String(now), dateInput)
                }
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
    }, [isLive, mode, dateInput, convert])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = (text: string) => {
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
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

    // Format number with commas
    const formatNumber = (num: number) => {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    }

    return (
        <div className="space-y-4">
            {/* Mode selector */}
            <div className="flex flex-wrap gap-2">
                <Button variant={mode === "timestamp-to-date" ? "default" : "outline"}
                    onClick={() => onModeChange("timestamp-to-date")}
                    className="timestamp-to-date"
                >
                    {t.timestampDate}
                </Button>
                <Button variant={mode === "date-to-timestamp" ? "default" : "outline"}
                    onClick={() => onModeChange("date-to-timestamp")}
                    className="date-to-timestamp"
                >
                    {t.dateTimestamp}
                </Button>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => {
                        const now = Math.floor(Date.now() / 1000)
                        setTimestampInput(String(now))
                        if (mode === "timestamp-to-date") {
                            convert("timestamp-to-date", String(now), dateInput)
                        }
                    }}
                    
                >
                    {t.now}
                </Button>
                <Button variant={isLive ? "secondary" : "outline"}
                    onClick={() => setIsLive(!isLive)}
                    
                >
                    {isLive ? t.live : t.live2}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={() => {
                        setTimestampInput("")
                        setDateInput("")
                        setResult(null)
                        setStatus({
                            type: "idle",
                            msg: t.enterAUnixTimestampOr
                        })
                    }}
                    
                >
                    {t.clear}
                </Button>
            </div>

            {/* Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mode === "timestamp-to-date" ? (
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.unixTimestampLabel}</span>
                            <span className="text-xs text-muted-foreground/80">{t.inSeconds2}</span>
                        </CardHeader>
                        <Input
                            data-handoff
                            type="number"
                            value={timestampInput}
                            onChange={(e) => onTimestampChange(e.target.value)}
                            placeholder="1700000000"
                            className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                        />
                    </Card>
                ) : (
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.dateTime2}</span>
                            <span className="text-xs text-muted-foreground/80">{t.localTime2}</span>
                        </CardHeader>
                        <Input
                            type="datetime-local"
                            value={dateInput}
                            onChange={(e) => onDateChange(e.target.value)}
                            className="w-full p-4 font-mono text-sm [color-scheme:dark] rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                        />
                    </Card>
                )}

                {/* Result Preview */}
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "timestamp-to-date" ? t.date : "Timestamp"}
            </span>
                        <Button variant="outline" size="xs"
                            onClick={() => {
                                if (result) {
                                    const text = mode === "timestamp-to-date"
                                        ? result.local
                                        : String(result.timestamp)
                                    copyResult(text)
                                }
                            }}
                            
                        >
                            {t.copy}
                        </Button>
                    </CardHeader>
                    <div className="p-4 font-mono text-sm text-warning break-all">
                        {result ? (
                            mode === "timestamp-to-date" ? result.local : String(result.timestamp)
                        ) : (
                            <span className="text-muted-foreground/80">{t.theResultAppearsHere}</span>
                        )}
                    </div>
                </Card>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Result Details */}
            {result && (
                <div className="space-y-3">
                    {/* Quick Info Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.timestampLabel}</div>
                            <div className="text-sm font-mono text-warning mt-1">{formatNumber(result.timestamp)}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.relative}</div>
                            <div className="text-sm font-mono text-success mt-1">{result.relative}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.dayOfWeek2}</div>
                            <div className="text-sm font-mono text-primary mt-1">{result.dayOfWeek}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-xs text-muted-foreground">{t.weekNumber}</div>
                            <div className="text-sm font-mono text-purple-300 mt-1">{result.weekNumber}</div>
                        </div>
                    </div>

                    {/* Detailed Info */}
                    <Card className="gap-0 py-0">
                        <div className="px-3 py-2 bg-muted border-b border-border">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.details2}</span>
                        </div>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">UTC</span>
                                <span className="text-foreground/70 font-mono">{result.utc}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">{t.localLabel}</span>
                                <span className="text-foreground/70 font-mono">{result.local}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">ISO 8601</span>
                                <span className="text-foreground/70 font-mono text-sm">{result.iso}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">{t.timeZone3}</span>
                                <span className="text-foreground/70 font-mono">{result.timezone}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">{t.dayOfYear}</span>
                                <span className="text-foreground/70 font-mono">{result.dayOfYear}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-border">
                                <span className="text-muted-foreground">{t.leapYear}</span>
                                <span className="text-foreground/70 font-mono">{result.isLeapYear ? t.yes : t.no}</span>
                            </div>
                        </div>
                    </Card>

                    {/* Quick Actions */}
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.iso)}
                            
                        >
                            📋 ISO
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.utc)}
                            
                        >
                            📋 UTC
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.local)}
                            
                        >
                            📋 {t.localLabel}
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(String(result.timestamp))}
                            
                        >
                            📋 {t.timestampLabel}
                        </Button>
                    </div>
                </div>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutUnixTimestamps}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">⏱️ {t.unixTimestampLabel}</span>
                        <br />{t.secondsSinceJanuary11970}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📅 Epoch</span>
                        <br />1970-01-01 00:00:00 UTC
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.timeZone4}</span>
                        <br />{t.utcBasedNote}
                    </div>
                </div>
            </Card>

        </div>
    )
}