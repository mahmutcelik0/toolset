"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { calendarDiff, toLocalInputValue, formatUnit } from "@/lib/date"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface DateDiffResult {
    startDate: Date
    endDate: Date
    years: number
    months: number
    days: number
    hours: number
    minutes: number
    seconds: number
    totalDays: number
    totalHours: number
    totalMinutes: number
    totalSeconds: number
    totalWeeks: number
    totalMonths: number
    totalYears: number
    isPast: boolean
    isFuture: boolean
    isToday: boolean
    formatted: string
}

export default function DateDifferenceCalculator({ t }: { t: Dictionary["components"]["time"] }) {
    const [startDate, setStartDate] = useState<string>("")
    const [endDate, setEndDate] = useState<string>("")
    const [result, setResult] = useState<DateDiffResult | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.pickAStartAndAn
    })
    
    const [includeTime, setIncludeTime] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Tarih farkını hesapla
    const calculateDifference = useCallback((start: string, end: string, includeTime: boolean) => {
        if (!start || !end) {
            setResult(null)
            setStatus({
                type: "idle",
                msg: !start && !end ? t.pickAStartAndAn : !start ? t.pickAStartDate : t.pickAnEndDate
            })
            return
        }

        const startDate = new Date(start)
        const endDate = new Date(end)

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            setResult(null)
            setStatus({
                type: "error",
                msg: t.invalidDateFormat
            })
            return
        }

        // Büyük/küçük kontrolü
        const isPast = endDate < startDate
        const isFuture = endDate > startDate
        const isToday = startDate.toDateString() === endDate.toDateString()

        // Farkı hesapla (milisaniye cinsinden)
        const diffMs = Math.abs(endDate.getTime() - startDate.getTime())
        const diffSeconds = Math.floor(diffMs / 1000)
        const diffMinutes = Math.floor(diffSeconds / 60)
        const diffHours = Math.floor(diffMinutes / 60)
        const diffDays = Math.floor(diffHours / 24)
        const diffWeeks = Math.floor(diffDays / 7)
        const diffMonths = Math.floor(diffDays / 30.44) // Ortalama ay uzunluğu
        const diffYears = Math.floor(diffDays / 365.25) // Ortalama yıl uzunluğu

        // Detaylı yıl, ay, gün hesabı
        const { years, months, days, hours, minutes, seconds } = calendarDiff(startDate, endDate)

        // Formatlı çıktı
        let formatted = ""
        const parts: string[] = []
        const unit = (value: number, name: Parameters<typeof formatUnit>[2]) => formatUnit(t.dateLocale, value, name)
        if (years > 0) parts.push(unit(years, "year"))
        if (months > 0) parts.push(unit(months, "month"))
        if (days > 0) parts.push(unit(days, "day"))
        if (includeTime) {
            if (hours > 0) parts.push(unit(hours, "hour"))
            if (minutes > 0) parts.push(unit(minutes, "minute"))
            if (seconds > 0) parts.push(unit(seconds, "second"))
        }
        formatted = parts.join(', ') || unit(0, "day")

        setResult({
            startDate,
            endDate,
            years,
            months,
            days,
            hours,
            minutes,
            seconds,
            totalDays: diffDays,
            totalHours: diffHours,
            totalMinutes: diffMinutes,
            totalSeconds: diffSeconds,
            totalWeeks: diffWeeks,
            totalMonths: diffMonths,
            totalYears: diffYears,
            isPast,
            isFuture,
            isToday,
            formatted
        })

        setStatus({
            type: "ok",
            msg: t.differenceCalculated,
            meta: isToday ? t.today : isPast ? t.past : t.future
        })
    }, [t])

    // Input değişiklikleri
    const onStartDateChange = useCallback((val: string) => {
        setStartDate(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => calculateDifference(val, endDate, includeTime), 300)
    }, [endDate, includeTime, calculateDifference])

    const onEndDateChange = useCallback((val: string) => {
        setEndDate(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => calculateDifference(startDate, val, includeTime), 300)
    }, [startDate, includeTime, calculateDifference])

    // İlk yükleme - örnek verilerle
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const now = new Date()
            const future = new Date(now)
            future.setDate(future.getDate() + 30)

            const startStr = toLocalInputValue(now)
            const endStr = toLocalInputValue(future)

            setStartDate(startStr)
            setEndDate(endStr)
            calculateDifference(startStr, endStr, includeTime)
        }
    }, [includeTime, calculateDifference])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!result) {
            showToast(t.noResultToCopy)
            return
        }
        const line = (label: string, value: string | number) => `- ${label}: ${value}`
        const text = [
            `${t.start}: ${result.startDate.toLocaleString(t.dateLocale)}`,
            `${t.end}: ${result.endDate.toLocaleString(t.dateLocale)}`,
            `${t.difference}: ${result.formatted}`,
            "",
            `${t.details}:`,
            line(t.years, result.years),
            line(t.months, result.months),
            line(t.days, result.days),
            ...(includeTime ? [line(t.hours, result.hours), line(t.minutes, result.minutes), line(t.seconds, result.seconds)] : []),
            "",
            `${t.total}:`,
            line(t.days, result.totalDays),
            line(t.weeks, result.totalWeeks),
            line(t.months, result.totalMonths),
            line(t.years, result.totalYears),
        ].join("\n")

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

    // Format tarih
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

    // Hızlı seçenekler
    const quickOptions = [
        { label: t.today, days: 0 },
        { label: t.n7Days, days: 7 },
        { label: t.n14Days, days: 14 },
        { label: t.n30Days, days: 30 },
        { label: t.n90Days, days: 90 },
        { label: t.n1Year, days: 365 },
    ]

    const setQuickEnd = (daysToAdd: number) => {
        if (!startDate) {
            showToast(t.pickAStartDateFirst)
            return
        }
        const start = new Date(startDate)
        const end = new Date(start)
        end.setDate(end.getDate() + daysToAdd)
        const endStr = toLocalInputValue(end)
        setEndDate(endStr)
        calculateDifference(startDate, endStr, includeTime)
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
                </Button>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={includeTime}
                        onCheckedChange={(checked) => {
                            setIncludeTime(checked)
                            setTimeout(() => calculateDifference(startDate, endDate, checked), 100)
                        }}
                        
                    />
                    {t.hoursMinutesSeconds}
                </label>
                <Button variant="outline"
                    onClick={() => {
                        const now = new Date()
                        const startStr = toLocalInputValue(now)
                        const future = new Date(now)
                        future.setDate(future.getDate() + 7)
                        const endStr = toLocalInputValue(future)
                        setStartDate(startStr)
                        setEndDate(endStr)
                        calculateDifference(startStr, endStr, includeTime)
                    }}
                    
                >
                    {t.example}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Quick Options */}
            <div className="flex flex-wrap gap-1.5">
                {quickOptions.map((opt) => (
                    <Button variant="outline" size="xs"
                        key={opt.days}
                        onClick={() => setQuickEnd(opt.days)}
                        
                    >
                        {opt.label}
                    </Button>
                ))}
            </div>

            {/* Date Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.start}</span>
                        <span className="text-xs text-muted-foreground/80">{t.dateTime}</span>
                    </CardHeader>
                    <Input
                        type="datetime-local"
                        value={startDate}
                        onChange={(e) => onStartDateChange(e.target.value)}
                        className="w-full p-4 font-mono text-sm [color-scheme:dark] rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.end}</span>
                        <span className="text-xs text-muted-foreground/80">{t.dateTime}</span>
                    </CardHeader>
                    <Input
                        type="datetime-local"
                        value={endDate}
                        onChange={(e) => onEndDateChange(e.target.value)}
                        className="w-full p-4 font-mono text-sm [color-scheme:dark] rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Results */}
            {result && (
                <>
                    {/* Main Result */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.difference}</span>
                            <span className={`text-xs font-medium ${result.isPast ? 'text-destructive' : result.isFuture ? 'text-success' : 'text-muted-foreground'}`}>
                {result.isToday ? t.today : result.isPast ? t.past : t.future}
              </span>
                        </CardHeader>
                        <div className="p-4">
                            <div className="text-2xl font-mono text-warning text-center">
                                {result.formatted}
                            </div>
                        </div>
                    </Card>

                    {/* Detail Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-2xl font-bold text-foreground">{result.years}</div>
                            <div className="text-xs text-muted-foreground">{t.years}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-2xl font-bold text-foreground">{result.months}</div>
                            <div className="text-xs text-muted-foreground">{t.months}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-2xl font-bold text-foreground">{result.days}</div>
                            <div className="text-xs text-muted-foreground">{t.days}</div>
                        </div>
                        {includeTime && (
                            <>
                                <div className="bg-card border border-border rounded-xl p-3 text-center">
                                    <div className="text-2xl font-bold text-foreground">{result.hours}</div>
                                    <div className="text-xs text-muted-foreground">{t.hours}</div>
                                </div>
                                <div className="bg-card border border-border rounded-xl p-3 text-center">
                                    <div className="text-2xl font-bold text-foreground">{result.minutes}</div>
                                    <div className="text-xs text-muted-foreground">{t.minutes}</div>
                                </div>
                                <div className="bg-card border border-border rounded-xl p-3 text-center">
                                    <div className="text-2xl font-bold text-foreground">{result.seconds}</div>
                                    <div className="text-xs text-muted-foreground">{t.seconds}</div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Total Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-lg font-mono text-success">{result.totalDays.toLocaleString()}</div>
                            <div className="text-xs text-muted-foreground">{t.totalDays}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-lg font-mono text-success">{result.totalWeeks.toLocaleString()}</div>
                            <div className="text-xs text-muted-foreground">{t.totalWeeks}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-lg font-mono text-success">{result.totalMonths.toLocaleString()}</div>
                            <div className="text-xs text-muted-foreground">{t.totalMonths}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3 text-center">
                            <div className="text-lg font-mono text-success">{result.totalYears.toLocaleString()}</div>
                            <div className="text-xs text-muted-foreground">{t.totalYears}</div>
                        </div>
                    </div>

                    {/* Date Display */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-card border border-border rounded-xl p-3">
                            <div className="text-xs text-muted-foreground">{t.start}</div>
                            <div className="text-sm font-mono text-foreground/70">{formatDate(result.startDate)}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl p-3">
                            <div className="text-xs text-muted-foreground">{t.end}</div>
                            <div className="text-sm font-mono text-foreground/70">{formatDate(result.endDate)}</div>
                        </div>
                    </div>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.about}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.yearMonthDay}</span>
                        <br />{t.showsTheDateDifferenceIn}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.totals}</span>
                        <br />{t.totalsInDaysWeeksMonths}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.time}</span>
                        <br />{t.optionToIncludeHoursMinutes}
                    </div>
                </div>
            </Card>

        </div>
    )
}