"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { offsetMinutes, zonedTimeToDate } from "@/lib/date"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Input } from "@/components/ui/input"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface Timezone {
    value: string
    label: string
    offset: number
    abbr: string
}

// IANA Zaman dilimleri (popüler olanlar)
const timezones: Timezone[] = [
    { value: "UTC", label: "UTC", offset: 0, abbr: "UTC" },
    { value: "Europe/London", label: "London", offset: 0, abbr: "GMT" },
    { value: "Europe/Istanbul", label: "Istanbul", offset: 180, abbr: "TRT" },
    { value: "Europe/Paris", label: "Paris", offset: 60, abbr: "CET" },
    { value: "Europe/Berlin", label: "Berlin", offset: 60, abbr: "CET" },
    { value: "Europe/Moscow", label: "Moscow", offset: 180, abbr: "MSK" },
    { value: "America/New_York", label: "New York", offset: -300, abbr: "EST" },
    { value: "America/Los_Angeles", label: "Los Angeles", offset: -480, abbr: "PST" },
    { value: "America/Chicago", label: "Chicago", offset: -360, abbr: "CST" },
    { value: "America/Denver", label: "Denver", offset: -420, abbr: "MST" },
    { value: "America/Toronto", label: "Toronto", offset: -300, abbr: "EST" },
    { value: "America/Sao_Paulo", label: "Sao Paulo", offset: -180, abbr: "BRT" },
    { value: "America/Mexico_City", label: "Mexico City", offset: -360, abbr: "CST" },
    { value: "Asia/Dubai", label: "Dubai", offset: 240, abbr: "GST" },
    { value: "Asia/Tokyo", label: "Tokyo", offset: 540, abbr: "JST" },
    { value: "Asia/Shanghai", label: "Shanghai", offset: 480, abbr: "CST" },
    { value: "Asia/Hong_Kong", label: "Hong Kong", offset: 480, abbr: "HKT" },
    { value: "Asia/Singapore", label: "Singapore", offset: 480, abbr: "SGT" },
    { value: "Asia/Seoul", label: "Seoul", offset: 540, abbr: "KST" },
    { value: "Asia/Kolkata", label: "Kolkata", offset: 330, abbr: "IST" }, // Asia/Mumbai yerine Asia/Kolkata
    { value: "Asia/Bangkok", label: "Bangkok", offset: 420, abbr: "ICT" },
    { value: "Asia/Jakarta", label: "Jakarta", offset: 420, abbr: "WIB" },
    { value: "Australia/Sydney", label: "Sydney", offset: 600, abbr: "AEDT" },
    { value: "Australia/Melbourne", label: "Melbourne", offset: 600, abbr: "AEDT" },
    { value: "Australia/Perth", label: "Perth", offset: 480, abbr: "AWST" },
    { value: "Pacific/Auckland", label: "Auckland", offset: 720, abbr: "NZDT" },
    { value: "Pacific/Honolulu", label: "Honolulu", offset: -600, abbr: "HST" },
    { value: "Africa/Cairo", label: "Cairo", offset: 120, abbr: "EET" },
    { value: "Africa/Johannesburg", label: "Johannesburg", offset: 120, abbr: "SAST" },
    { value: "America/Anchorage", label: "Anchorage", offset: -540, abbr: "AKST" },
    { value: "Pacific/Fiji", label: "Fiji", offset: 720, abbr: "FJT" },
    { value: "Pacific/Guam", label: "Guam", offset: 600, abbr: "ChST" },
]

export default function TimezoneConverter({ t }: { t: Dictionary["components"]["time"] }) {
    // Şehir adı seçili dilde; anahtar "America/New_York" -> "new_york"
    const city = useCallback((tz: Timezone) => (t.cities as Record<string, string>)[tz.value.split("/")[1]?.toLowerCase()] ?? tz.label, [t])

    const [fromTimezone, setFromTimezone] = useState<string>("UTC")
    const [toTimezone, setToTimezone] = useState<string>("America/New_York")
    const [dateInput, setDateInput] = useState<string>("")
    const [result, setResult] = useState<{
        fromDate: Date
        toDate: Date
        fromTime: string
        toTime: string
        fromOffset: number
        toOffset: number
        diffHours: number
    } | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.pickADateOrUse
    })
    
    const [useCurrentTime, setUseCurrentTime] = useState<boolean>(true)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Zaman dilimindeki tarihi al
    const getDateInTimezone = useCallback((date: Date, timezone: string): Date => {
        try {
            const formatter = new Intl.DateTimeFormat('en-US', {
                timeZone: timezone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            })

            const parts = formatter.formatToParts(date)
            const values: Record<string, string> = {}
            for (const part of parts) {
                values[part.type] = part.value
            }

            const year = parseInt(values.year || '1970')
            const month = parseInt(values.month || '1') - 1
            const day = parseInt(values.day || '1')
            const hour = parseInt(values.hour || '0')
            const minute = parseInt(values.minute || '0')
            const second = parseInt(values.second || '0')

            return new Date(year, month, day, hour, minute, second)
        } catch {
            // Fallback: UTC kullan
            return new Date(date)
        }
    }, [])

    // Ana dönüşüm fonksiyonu
    const convert = useCallback((fromTz: string, toTz: string, dateStr: string) => {
        let baseDate: Date

        if (dateStr && dateStr.trim()) {
            // Girilen saat kaynak saat dilimine aittir
            baseDate = zonedTimeToDate(dateStr, fromTz)
            if (isNaN(baseDate.getTime())) {
                setStatus({
                    type: "error",
                    msg: t.invalidDateFormat
                })
                return
            }
        } else {
            baseDate = new Date()
        }

        try {
            const fromDate = getDateInTimezone(baseDate, fromTz)
            const toDate = getDateInTimezone(baseDate, toTz)

            const fromOffset = offsetMinutes(fromTz, baseDate)
            const toOffset = offsetMinutes(toTz, baseDate)
            const diffHours = (toOffset - fromOffset) / 60

            setResult({
                fromDate,
                toDate,
                fromTime: fromDate.toLocaleTimeString('en-US', { hour12: false }),
                toTime: toDate.toLocaleTimeString('en-US', { hour12: false }),
                fromOffset,
                toOffset,
                diffHours
            })

            const fromTzInfo = timezones.find(t => t.value === fromTz)
            const toTzInfo = timezones.find(t => t.value === toTz)

            setStatus({
                type: "ok",
                msg: `${(fromTzInfo ? city(fromTzInfo) : fromTz)} → ${(toTzInfo ? city(toTzInfo) : toTz)}`,
                meta: format(t.diffMeta, { value: `${diffHours > 0 ? '+' : ''}${diffHours}` })
            })
        } catch (e) {
            const error = e as Error
            setResult(null)
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [getDateInTimezone, t, city])

    // Input değişiklikleri
    const onDateChange = useCallback((val: string) => {
        setDateInput(val)
        setUseCurrentTime(false)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => convert(fromTimezone, toTimezone, val), 300)
    }, [fromTimezone, toTimezone, convert])

    const onFromTimezoneChange = useCallback((val: string) => {
        setFromTimezone(val)
        if (useCurrentTime) {
            convert(val, toTimezone, "")
        } else {
            convert(val, toTimezone, dateInput)
        }
    }, [toTimezone, dateInput, useCurrentTime, convert])

    const onToTimezoneChange = useCallback((val: string) => {
        setToTimezone(val)
        if (useCurrentTime) {
            convert(fromTimezone, val, "")
        } else {
            convert(fromTimezone, val, dateInput)
        }
    }, [fromTimezone, dateInput, useCurrentTime, convert])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convert(fromTimezone, toTimezone, "")
        }
    }, [fromTimezone, toTimezone, convert])

    // Zaman dilimi etiketleri
    const getTimezoneLabel = (value: string): string => {
        const tz = timezones.find(t => t.value === value)
        if (!tz) return value
        return `${city(tz)} (${tz.abbr})`
    }

    const getTimezoneOffsetLabel = (value: string): string => {
        const at = !useCurrentTime && dateInput ? zonedTimeToDate(dateInput, fromTimezone) : new Date()
        const offset = offsetMinutes(value, isNaN(at.getTime()) ? new Date() : at)
        const hours = Math.floor(Math.abs(offset) / 60)
        const minutes = Math.abs(offset) % 60
        const sign = offset >= 0 ? '+' : '-'
        return `UTC${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!result) {
            showToast(t.noResultToCopy)
            return
        }
        const fromTzInfo = timezones.find(t => t.value === fromTimezone)
        const toTzInfo = timezones.find(t => t.value === toTimezone)
        const text = `
${(fromTzInfo ? city(fromTzInfo) : fromTimezone)} (${getTimezoneOffsetLabel(fromTimezone)}): ${result.fromDate.toLocaleString()}
${(toTzInfo ? city(toTzInfo) : toTimezone)} (${getTimezoneOffsetLabel(toTimezone)}): ${result.toDate.toLocaleString()}
${format(t.diffMeta, { value: `${result.diffHours > 0 ? '+' : ''}${result.diffHours}` })}
    `.trim()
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

    // Format date
    const formatDate = (date: Date): string => {
        return date.toLocaleString(t.dateLocale, {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        })
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant={useCurrentTime ? "secondary" : "outline"}
                    onClick={() => {
                        setUseCurrentTime(true)
                        setDateInput("")
                        convert(fromTimezone, toTimezone, "")
                    }}
                    
                >
                    {t.now}
                </Button>
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
                </Button>
                <Button variant="outline"
                    onClick={() => {
                        const temp = fromTimezone
                        setFromTimezone(toTimezone)
                        setToTimezone(temp)
                        if (useCurrentTime) {
                            convert(toTimezone, temp, "")
                        } else {
                            convert(toTimezone, temp, dateInput)
                        }
                    }}
                    
                >
                    {t.swap}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Timezone Selectors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.from}</span>
                        <span className="text-xs text-muted-foreground/80">{getTimezoneOffsetLabel(fromTimezone)}</span>
                    </CardHeader>
                    <NativeSelect
                        value={fromTimezone}
                        onChange={(e) => onFromTimezoneChange(e.target.value)}
                        className="w-full [&_select]:border-0"
                    >
                        {timezones.map((tz) => (
                            <NativeSelectOption key={tz.value} value={tz.value}>
                                {city(tz)} ({tz.abbr}) - {getTimezoneOffsetLabel(tz.value)}
                            </NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Card>

                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.to}</span>
                        <span className="text-xs text-muted-foreground/80">{getTimezoneOffsetLabel(toTimezone)}</span>
                    </CardHeader>
                    <NativeSelect
                        value={toTimezone}
                        onChange={(e) => onToTimezoneChange(e.target.value)}
                        className="w-full [&_select]:border-0"
                    >
                        {timezones.map((tz) => (
                            <NativeSelectOption key={tz.value} value={tz.value}>
                                {city(tz)} ({tz.abbr}) - {getTimezoneOffsetLabel(tz.value)}
                            </NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Card>
            </div>

            {/* Date Input */}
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
                    placeholder={t.pickADateOrLeave}
                />
            </Card>

            {/* Results */}
            {result && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
              <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
                {getTimezoneLabel(fromTimezone)}
              </span>
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult()}
                                
                            >
                                {t.copy}
                            </Button>
                        </CardHeader>
                        <div className="p-4">
                            <div className="text-lg font-mono text-warning">
                                {formatDate(result.fromDate)}
                            </div>
                            <div className="text-xs text-muted-foreground/80 mt-2">
                                {getTimezoneOffsetLabel(fromTimezone)}
                            </div>
                        </div>
                    </Card>

                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
              <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
                {getTimezoneLabel(toTimezone)}
              </span>
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult()}
                                
                            >
                                {t.copy}
                            </Button>
                        </CardHeader>
                        <div className="p-4">
                            <div className="text-lg font-mono text-success">
                                {formatDate(result.toDate)}
                            </div>
                            <div className="text-xs text-muted-foreground/80 mt-2">
                                {getTimezoneOffsetLabel(toTimezone)}
                            </div>
                        </div>
                    </Card>
                </div>
            )}

            {/* Difference */}
            {result && (
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.timeDifference}</span>
                    </div>
                    <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                        <div>
                            <div className="text-xs text-muted-foreground">{t.sourceOffset}</div>
                            <div className="text-lg font-mono text-foreground/80">{getTimezoneOffsetLabel(fromTimezone)}</div>
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground">{t.targetOffset}</div>
                            <div className="text-lg font-mono text-foreground/80">{getTimezoneOffsetLabel(toTimezone)}</div>
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground">{t.difference}</div>
                            <div className={`text-lg font-mono ${result.diffHours > 0 ? 'text-success' : result.diffHours < 0 ? 'text-destructive' : 'text-foreground/80'}`}>
                                {result.diffHours > 0 ? '+' : ''}{result.diffHours} {t.hoursWord}
                            </div>
                        </div>
                    </div>
                </Card>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutTimeZones}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🌍 UTC</span>
                        <br />{t.coordinatedUniversalTimeTheBase}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.offset}</span>
                        <br />{t.offsetInfo}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🏷️ IANA</span>
                        <br />{t.timeZoneInRegionCity}
                    </div>
                </div>
            </Card>

        </div>
    )
}