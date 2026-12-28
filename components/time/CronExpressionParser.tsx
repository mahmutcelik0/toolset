"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { monthName, weekdayName } from "@/lib/date"
import { cronDayMatches, parseCronValues } from "@/lib/cron"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface CronField {
    expression: string
    description: string
    values: number[]
    isValid: boolean
}

interface CronResult {
    minute: CronField
    hour: CronField
    dayOfMonth: CronField
    month: CronField
    dayOfWeek: CronField
    raw: string
    humanReadable: string
    nextDates: Date[]
    isValid: boolean
    error?: string
}

// Ay isimleri
const MONTHS = [
    { name: "January", short: "Jan", number: 1 },
    { name: "February", short: "Feb", number: 2 },
    { name: "March", short: "Mar", number: 3 },
    { name: "April", short: "Apr", number: 4 },
    { name: "May", short: "May", number: 5 },
    { name: "June", short: "Jun", number: 6 },
    { name: "July", short: "Jul", number: 7 },
    { name: "August", short: "Aug", number: 8 },
    { name: "September", short: "Sep", number: 9 },
    { name: "October", short: "Oct", number: 10 },
    { name: "November", short: "Nov", number: 11 },
    { name: "December", short: "Dec", number: 12 },
]

// Haftanın günleri
const DAYS_OF_WEEK = [
    { name: "Sunday", short: "Sun", number: 0 },
    { name: "Monday", short: "Mon", number: 1 },
    { name: "Tuesday", short: "Tue", number: 2 },
    { name: "Wednesday", short: "Wed", number: 3 },
    { name: "Thursday", short: "Thu", number: 4 },
    { name: "Friday", short: "Fri", number: 5 },
    { name: "Saturday", short: "Sat", number: 6 },
]

const SAMPLE_CRON = "*/15 9-17 * * MON-FRI"

export default function CronExpressionParser({ t }: { t: Dictionary["components"]["time"] }) {
    const [cronInput, setCronInput] = useState<string>(SAMPLE_CRON)
    const [result, setResult] = useState<CronResult | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterACronExpressionAnd
    })
    
    const [showNextDates, setShowNextDates] = useState<boolean>(true)
    const [nextDatesCount, setNextDatesCount] = useState<number>(5)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Cron ifadesini çözümle
    const parseCron = useCallback((cron: string): CronResult | null => {
        const parts = cron.trim().split(/\s+/)
        if (parts.length < 5 || parts.length > 6) {
            return {
                minute: { expression: "", description: "", values: [], isValid: false },
                hour: { expression: "", description: "", values: [], isValid: false },
                dayOfMonth: { expression: "", description: "", values: [], isValid: false },
                month: { expression: "", description: "", values: [], isValid: false },
                dayOfWeek: { expression: "", description: "", values: [], isValid: false },
                raw: cron,
                humanReadable: "",
                nextDates: [],
                isValid: false,
                error: t.aCronExpressionNeeds5
            }
        }

        const [minute, hour, dayOfMonth, month, dayOfWeek] = parts

        // Alanları çözümle
        const minuteField = parseField(minute, 0, 59)
        const hourField = parseField(hour, 0, 23)
        const dayOfMonthField = parseField(dayOfMonth, 1, 31)
        const monthField = parseMonthField(month)
        const dayOfWeekField = parseDayOfWeekField(dayOfWeek)

        const isValid = minuteField.isValid && hourField.isValid && dayOfMonthField.isValid && monthField.isValid && dayOfWeekField.isValid

        // İnsan okunabilir açıklama
        const humanReadable = generateHumanReadable(minuteField, hourField, dayOfMonthField, monthField, dayOfWeekField)

        // Sonraki çalışma tarihleri
        let nextDates: Date[] = []
        if (isValid) {
            nextDates = getNextExecutionDates(
                minuteField.values,
                hourField.values,
                dayOfMonthField.values,
                monthField.values,
                dayOfWeekField.values,
                nextDatesCount
            )
        }

        return {
            minute: minuteField,
            hour: hourField,
            dayOfMonth: dayOfMonthField,
            month: monthField,
            dayOfWeek: dayOfWeekField,
            raw: cron,
            humanReadable,
            nextDates,
            isValid,
        }
    }, [nextDatesCount, t])

    // Alan çözümleme
    const parseField = (field: string, min: number, max: number): CronField => {
        const values = parseCronValues(field, min, max)
        const [base, step] = field.split("/")
        const description = !values ? format(t.invalidField, { field })
            : field === "*" ? t.everyValue
                : field.includes(",") ? values.join(', ')
                    : step ? format(t.stepOfBase, { step, base: base === '*' ? t.allValues : base })
                        : base.includes("-") ? format(t.rangeOf, { from: base.split('-')[0], to: base.split('-')[1] })
                            : field

        return { expression: field, description, values: values ?? [], isValid: values !== null }
    }

    // Ay alanı çözümleme (sayı veya isim)
    const parseMonthField = (field: string): CronField => {
        let processedField = field
        // Ay isimlerini sayılara çevir
        for (const month of MONTHS) {
            processedField = processedField.replace(new RegExp(month.short, 'gi'), String(month.number))
            processedField = processedField.replace(new RegExp(month.name, 'gi'), String(month.number))
        }
        return parseField(processedField, 1, 12)
    }

    // Gün alanı çözümleme (sayı veya isim)
    const parseDayOfWeekField = (field: string): CronField => {
        let processedField = field
        // Haftanın günlerini sayılara çevir
        for (const day of DAYS_OF_WEEK) {
            processedField = processedField.replace(new RegExp(day.short, 'gi'), String(day.number))
            processedField = processedField.replace(new RegExp(day.name, 'gi'), String(day.number))
        }
        // 7'yi 0'a çevir (Pazar için)
        processedField = processedField.replace(/\b7\b/g, '0')
        return parseField(processedField, 0, 6)
    }

    // İnsan okunabilir açıklama oluştur
    const generateHumanReadable = (
        minute: CronField,
        hour: CronField,
        dayOfMonth: CronField,
        month: CronField,
        dayOfWeek: CronField
    ): string => {
        const parts: string[] = []

        const list = (values: number[]) => {
            const consecutive = values.every((v, i) => i === 0 || v - values[i - 1] === 1)
            return consecutive ? `${values[0]}-${values[values.length - 1]}` : values.join(', ')
        }

        // Dakika
        if (minute.values.length === 60) parts.push(t.everyMinute)
        else if (minute.values.length > 1) parts.push(format(t.atMinutes, { value: list(minute.values) }))
        else if (minute.values.length === 1) parts.push(format(t.atMinute, { value: minute.values[0] }))

        // Saat
        if (hour.values.length === 24) parts.push(t.everyHour)
        else if (hour.values.length > 1) parts.push(format(t.atHours, { value: list(hour.values) }))
        else if (hour.values.length === 1) parts.push(format(t.atHour, { value: hour.values[0] }))

        // Gün
        if (dayOfMonth.values.length === 31) parts.push(t.everyDay)
        else if (dayOfMonth.values.length > 1) parts.push(format(t.onDays, { value: dayOfMonth.values.join(', ') }))
        else if (dayOfMonth.values.length === 1) parts.push(format(t.onDay, { value: dayOfMonth.values[0] }))

        // Ay
        if (month.values.length === 12) parts.push(t.everyMonth)
        else if (month.values.length > 0) parts.push(`(${month.values.map(m => monthName(t.dateLocale, m, "short")).join(', ')})`)

        // Haftanın günü
        if (dayOfWeek.values.length === 7) parts.push(t.everyWeekday)
        else if (dayOfWeek.values.length > 0) parts.push(`(${dayOfWeek.values.map(d => weekdayName(t.dateLocale, d, "short")).join(', ')})`)

        const sentence = parts.join(', ')
        return sentence ? sentence.charAt(0).toLocaleUpperCase(t.dateLocale) + sentence.slice(1) : t.invalidExpression
    }

    // Sonraki çalışma tarihlerini hesapla
    const getNextExecutionDates = (
        minutes: number[],
        hours: number[],
        daysOfMonth: number[],
        months: number[],
        daysOfWeek: number[],
        count: number
    ): Date[] => {
        const dates: Date[] = []
        const now = new Date()
        let year = now.getFullYear()
        let month = now.getMonth()
        let day = now.getDate()
        let hour = now.getHours()
        let minute = now.getMinutes()

        let attempts = 0
        const maxAttempts = 10000

        while (dates.length < count && attempts < maxAttempts) {
            attempts++

            // Ay kontrolü
            if (!months.includes(month + 1)) {
                month++
                if (month > 11) { month = 0; year++ }
                day = 1
                hour = 0
                minute = 0
                continue
            }

            // Gün kontrolü
            const lastDayOfMonth = new Date(year, month + 1, 0).getDate()
            if (!cronDayMatches(new Date(year, month, day), daysOfMonth, daysOfWeek)) {
                day++
                if (day > lastDayOfMonth) { day = 1; month++ }
                if (month > 11) { month = 0; year++ }
                hour = 0
                minute = 0
                continue
            }

            if (!hours.includes(hour)) {
                hour++
                if (hour > 23) { hour = 0; day++ }
                minute = 0
                continue
            }

            // Dakika kontrolü
            if (!minutes.includes(minute)) {
                minute++
                if (minute > 59) { minute = 0; hour++ }
                continue
            }

            const date = new Date(year, month, day, hour, minute)
            if (date.getTime() > now.getTime()) {
                dates.push(date)
            }

            minute++
            if (minute > 59) { minute = 0; hour++ }
            if (hour > 23) { hour = 0; day++ }
            if (day > new Date(year, month + 1, 0).getDate()) { day = 1; month++ }
            if (month > 11) { month = 0; year++ }
        }

        return dates
    }

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setCronInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => {
            const result = parseCron(val)
            if (result) {
                setResult(result)
                if (result.isValid) {
                    setStatus({
                        type: "ok",
                        msg: t.cronExpressionParsed,
                        meta: result.humanReadable
                    })
                } else {
                    setStatus({
                        type: "error",
                        msg: `${result.error || t.invalidCronExpression}`
                    })
                }
            }
        }, 300)
    }, [parseCron, t])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const result = parseCron(SAMPLE_CRON)
            if (result) {
                setResult(result)
                setStatus({
                    type: "ok",
                    msg: t.cronExpressionParsed,
                    meta: result.humanReadable
                })
            }
        }
    }, [parseCron, t])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!result) {
            showToast(t.noResultToCopy)
            return
        }
        let text = `${t.cronExpression}: ${result.raw}\n\n`
        text += `${t.fieldMinute}: ${result.minute.description}\n`
        text += `${t.fieldHour}: ${result.hour.description}\n`
        text += `${t.fieldDay}: ${result.dayOfMonth.description}\n`
        text += `${t.fieldMonth}: ${result.month.description}\n`
        text += `${t.fieldWeekday}: ${result.dayOfWeek.description}\n\n`
        text += `${t.description}: ${result.humanReadable}\n`

        if (result.nextDates.length > 0) {
            text += `\n${t.nextRuns}:\n`
            result.nextDates.forEach((date, i) => {
                text += `  ${i+1}. ${date.toLocaleString(t.dateLocale)}\n`
            })
        }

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

    // Örnek cron ifadeleri
    const examples = [
        { label: t.everyMinute2, value: "* * * * *" },
        { label: t.everyHourOnTheHour, value: "0 * * * *" },
        { label: t.everyDayAt0900, value: "0 9 * * *" },
        { label: t.weekdaysAt0900, value: "0 9 * * MON-FRI" },
        { label: t.every15Minutes, value: "*/15 * * * *" },
        { label: t.firstDayOfTheMonth, value: "0 0 1 * *" },
    ]

    // Alan etiketleri
    const fieldLabels = [
        { key: 'minute', label: t.minute, range: '0-59' },
        { key: 'hour', label: t.hour, range: '0-23' },
        { key: 'dayOfMonth', label: t.day, range: '1-31' },
        { key: 'month', label: t.month, range: '1-12' },
        { key: 'dayOfWeek', label: t.dayOfWeek, range: '0-6' },
    ]

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.value}
                        onClick={() => {
                            setCronInput(example.value)
                            const result = parseCron(example.value)
                            if (result) {
                                setResult(result)
                                setStatus({
                                    type: "ok",
                                    msg: t.cronExpressionParsed,
                                    meta: result.humanReadable
                                })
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
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
                </Button>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={showNextDates}
                        onCheckedChange={(checked) => setShowNextDates(checked)}
                        
                    />
                    {t.showNextRunTimes}
                </label>
                {showNextDates && (
                    <NativeSelect
                        value={nextDatesCount}
                        onChange={(e) => setNextDatesCount(parseInt(e.target.value))}
                        
                    >
                        {[3, 5, 10, 20].map((num) => (
                            <NativeSelectOption key={num} value={num}>{num} {t.itemsWord}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                )}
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
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.cronExpression2}</span>
                    <span className="text-xs text-muted-foreground/80">{t.minuteHourDayMonthWeekday}</span>
                </CardHeader>
                <Input
                    type="text"
                    value={cronInput}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder="* * * * *"
                    className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Human Readable */}
            {result && result.isValid && (
                <div className="bg-success/10 border border-success/20 rounded-xl p-4">
                    <div className="text-xs text-muted-foreground">{t.inPlainWords}</div>
                    <div className="text-lg font-medium text-success mt-1">
                        {result.humanReadable}
                    </div>
                </div>
            )}

            {/* Field Details */}
            {result && result.isValid && (
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.fieldDetails}</span>
                    </div>
                    <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-2">
                        {fieldLabels.map((field) => {
                            const fieldData = result[field.key as keyof CronResult] as CronField
                            return (
                                <div key={field.key} className="bg-foreground/5 rounded-lg p-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-muted-foreground">{field.label}</span>
                                        <span className="text-[10px] text-muted-foreground/80">{field.range}</span>
                                    </div>
                                    <div className="text-sm font-mono text-warning mt-1">
                                        {fieldData.expression || '-'}
                                    </div>
                                    <div className="text-[10px] text-muted-foreground mt-1 truncate">
                                        {fieldData.description || t.invalid}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            )}

            {/* Next Dates */}
            {result && result.isValid && showNextDates && result.nextDates.length > 0 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.nextRunTimes}</span>
                        <span className="text-xs text-muted-foreground/80">{result.nextDates.length} {t.itemsWord}</span>
                    </CardHeader>
                    <div className="p-4 space-y-1">
                        {result.nextDates.map((date, index) => (
                            <div key={index} className="flex items-center gap-3 py-1 border-b border-border last:border-0">
                                <span className="text-xs text-muted-foreground/80 min-w-8">#{index + 1}</span>
                                <span className="font-mono text-sm text-foreground/80">
                  {date.toLocaleString(t.dateLocale, {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: false
                  })}
                </span>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutCron}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 {t.formatLabel}</span>
                        <br />{t.minuteHourDayMonthWeekday}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.specialValues}</span>
                        <br />{t.everyStepRangeList}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.weekdays}</span>
                        <br />{t.n06SundaySaturdayMon}
                    </div>
                </div>
            </Card>

        </div>
    )
}