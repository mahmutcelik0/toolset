"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { monthName, weekdayName } from "@/lib/date"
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

const getMonths = (locale: string) => Array.from({ length: 12 }, (_, i) => ({ name: monthName(locale, i + 1), short: monthName(locale, i + 1, "short"), number: i + 1 }))

const getDays = (locale: string) => Array.from({ length: 7 }, (_, i) => ({ name: weekdayName(locale, i), short: weekdayName(locale, i, "short"), number: i }))

// İnsan okunabilir açıklama oluştur
const generateDescription = (t: Dictionary["components"]["time"], minute: string, hour: string, day: string, month: string, weekDay: string): string => {
    const MONTHS = getMonths(t.dateLocale)
    const DAYS_OF_WEEK = getDays(t.dateLocale)
    const parts: string[] = []
    const commas = (value: string) => value.replace(/,/g, ', ')
    const dayName = (n: number) => DAYS_OF_WEEK.find(d => d.number === n)?.name || String(n)
    const monthShort = (n: number) => MONTHS.find(m => m.number === n)?.short || String(n)

    // Dakika
    if (minute === "*") parts.push(t.everyMinute)
    else if (minute.startsWith("*/")) parts.push(format(t.everyNMinutes, { value: minute.substring(2) }))
    else if (minute.includes("-") || minute.includes(",")) parts.push(format(t.atMinutes, { value: commas(minute) }))
    else parts.push(format(t.atMinute, { value: minute }))

    // Saat
    if (hour === "*") parts.push(t.everyHour)
    else if (hour.startsWith("*/")) parts.push(format(t.everyNHours, { value: hour.substring(2) }))
    else if (hour.includes("-") || hour.includes(",")) parts.push(format(t.atHours, { value: commas(hour) }))
    else parts.push(format(t.atHour, { value: hour }))

    // Gün
    if (day === "*") {
        if (weekDay === "*") parts.push(t.everyDay)
        else if (weekDay.startsWith("*/")) parts.push(format(t.everyNWeekdays, { value: weekDay.substring(2) }))
        else if (weekDay.includes("-")) {
            const [s, e] = weekDay.split('-').map(Number)
            parts.push(`(${dayName(s)} - ${dayName(e)})`)
        } else if (weekDay.includes(",")) {
            parts.push(`(${weekDay.split(',').map(Number).map(dayName).join(', ')})`)
        } else if (!isNaN(Number(weekDay))) {
            parts.push(`(${format(t.everyNamedDay, { value: dayName(Number(weekDay)) })})`)
        }
    } else if (day.startsWith("*/")) parts.push(format(t.everyNDays, { value: day.substring(2) }))
    else if (day.includes("-") || day.includes(",")) parts.push(format(t.onDays, { value: commas(day) }))
    else parts.push(format(t.onDay, { value: day }))

    // Ay
    if (month !== "*") {
        if (month.includes("-")) {
            const [s, e] = month.split('-').map(Number)
            parts.push(format(t.inMonths, { value: `${monthShort(s)}-${monthShort(e)}` }))
        } else if (month.includes(",")) {
            parts.push(format(t.inMonths, { value: month.split(',').map(Number).map(monthShort).join(', ') }))
        } else if (!isNaN(Number(month))) {
            parts.push(format(t.inMonths, { value: MONTHS.find(m => m.number === Number(month))?.name || month }))
        }
    }

    const sentence = parts.join(', ')
    return sentence ? sentence.charAt(0).toLocaleUpperCase(t.dateLocale) + sentence.slice(1) : t.invalidExpression
}

// Alan değerini oluştur
const buildField = (
    type: string,
    value: string,
    start: string,
    end: string,
    step: string,
    list: string,
    defaultEvery: string
): string => {
    switch (type) {
        case "every":
            return defaultEvery
        case "specific":
            return value || "0"
        case "range":
            return `${start}-${end}`
        case "step":
            return `*/${step}`
        case "rangeStep":
            return `${start}-${end}/${step}`
        case "list":
            return list || "0"
        default:
            return defaultEvery
    }
}

export default function CronGenerator({ t }: { t: Dictionary["components"]["time"] }) {
    // Cron alanları için state'ler
    const [minuteType, setMinuteType] = useState<string>("every")
    const [minuteValue, setMinuteValue] = useState<string>("")
    const [minuteStart, setMinuteStart] = useState<string>("0")
    const [minuteEnd, setMinuteEnd] = useState<string>("59")
    const [minuteStep, setMinuteStep] = useState<string>("1")
    const [minuteList, setMinuteList] = useState<string>("0,15,30,45")

    const [hourType, setHourType] = useState<string>("every")
    const [hourValue, setHourValue] = useState<string>("")
    const [hourStart, setHourStart] = useState<string>("0")
    const [hourEnd, setHourEnd] = useState<string>("23")
    const [hourStep, setHourStep] = useState<string>("1")
    const [hourList, setHourList] = useState<string>("0,6,12,18")

    const [dayType, setDayType] = useState<string>("every")
    const [dayValue, setDayValue] = useState<string>("")
    const [dayStart, setDayStart] = useState<string>("1")
    const [dayEnd, setDayEnd] = useState<string>("31")
    const [dayStep, setDayStep] = useState<string>("1")
    const [dayList, setDayList] = useState<string>("1,15")

    const [monthType, setMonthType] = useState<string>("every")
    const [monthValue, setMonthValue] = useState<string>("")
    const [monthStart, setMonthStart] = useState<string>("1")
    const [monthEnd, setMonthEnd] = useState<string>("12")
    const [monthStep, setMonthStep] = useState<string>("1")
    const [monthList, setMonthList] = useState<string>("1,6,12")

    const [weekDayType, setWeekDayType] = useState<string>("every")
    const [weekDayValue, setWeekDayValue] = useState<string>("")
    const [weekDayStart, setWeekDayStart] = useState<string>("0")
    const [weekDayEnd, setWeekDayEnd] = useState<string>("6")
    const [weekDayStep, setWeekDayStep] = useState<string>("1")
    const [weekDayList, setWeekDayList] = useState<string>("0,1,2,3,4,5,6")
    const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5])

    const [cronExpression, setCronExpression] = useState<string>("")
    const [humanReadable, setHumanReadable] = useState<string>("")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.adjustTheOptionsToBuild
    })
    
    const [selectedPreset, setSelectedPreset] = useState<string>("")
    const isFirstRender = useRef(true)
    const DAYS_OF_WEEK = getDays(t.dateLocale)

    // Preset'ler
    const presets = [
        { label: t.everyMinute3, cron: "* * * * *", description: t.runsEveryMinute },
        { label: t.every5Minutes, cron: "*/5 * * * *", description: t.runsOnceEvery5Minutes },
        { label: t.every15Minutes2, cron: "*/15 * * * *", description: t.runsOnceEvery15Minutes },
        { label: t.every30Minutes, cron: "*/30 * * * *", description: t.runsOnceEvery30Minutes },
        { label: t.hourly, cron: "0 * * * *", description: t.runsAtTheStartOf },
        { label: t.every2Hours, cron: "0 */2 * * *", description: t.runsOnceEvery2Hours },
        { label: t.dailyAt0900, cron: "0 9 * * *", description: t.runsEveryDayAt09 },
        { label: t.weekdaysAt0900, cron: "0 9 * * 1-5", description: t.runsAt0900On },
        { label: t.mondaysAt0900, cron: "0 9 * * 1", description: t.runsEveryMondayAt09 },
        { label: t.n1stOfTheMonth00, cron: "0 0 1 * *", description: t.runsAtMidnightOnThe },
        { label: t.fridaysAt1700, cron: "0 17 * * 5", description: t.runsEveryFridayAt17 },
        { label: t.weekendsAt1000, cron: "0 10 * * 0,6", description: t.runsAt1000On },
    ]

    // Cron ifadesi oluştur
    const generateCron = useCallback(() => {
        const minute = buildField(minuteType, minuteValue, minuteStart, minuteEnd, minuteStep, minuteList, "*")
        const hour = buildField(hourType, hourValue, hourStart, hourEnd, hourStep, hourList, "*")
        const day = buildField(dayType, dayValue, dayStart, dayEnd, dayStep, dayList, "*")
        const month = buildField(monthType, monthValue, monthStart, monthEnd, monthStep, monthList, "*")

        let weekDay = "*"
        if (weekDayType === "specific") {
            weekDay = weekDayValue || "0"
        } else if (weekDayType === "range") {
            weekDay = `${weekDayStart}-${weekDayEnd}`
        } else if (weekDayType === "step") {
            weekDay = `*/${weekDayStep}`
        } else if (weekDayType === "rangeStep") {
            weekDay = `${weekDayStart}-${weekDayEnd}/${weekDayStep}`
        } else if (weekDayType === "list") {
            weekDay = weekDayList || "0"
        } else if (weekDayType === "selected") {
            weekDay = selectedDays.length > 0 ? selectedDays.sort((a, b) => a - b).join(',') : "*"
        }

        const cron = `${minute} ${hour} ${day} ${month} ${weekDay}`
        setCronExpression(cron)

        const description = generateDescription(t, minute, hour, day, month, weekDay)
        setHumanReadable(description)

        setStatus({
            type: "ok",
            msg: t.cronExpressionCreated,
            meta: cron
        })

        return cron
    }, [
        minuteType, minuteValue, minuteStart, minuteEnd, minuteStep, minuteList,
        hourType, hourValue, hourStart, hourEnd, hourStep, hourList,
        dayType, dayValue, dayStart, dayEnd, dayStep, dayList,
        monthType, monthValue, monthStart, monthEnd, monthStep, monthList,
        weekDayType, weekDayValue, weekDayStart, weekDayEnd, weekDayStep, weekDayList, selectedDays, t
    ])

    // Preset uygula
    const applyPreset = useCallback((cron: string) => {
        setSelectedPreset(cron)
        setCronExpression(cron)

        const parts = cron.split(' ')
        if (parts.length >= 5) {
            const [minute, hour, day, month, weekDay] = parts

            // Dakika
            if (minute === "*") setMinuteType("every")
            else if (minute.startsWith("*/")) { setMinuteType("step"); setMinuteStep(minute.substring(2)) }
            else if (minute.includes("-")) { setMinuteType("range"); const [s, e] = minute.split('-'); setMinuteStart(s); setMinuteEnd(e) }
            else if (minute.includes(",")) { setMinuteType("list"); setMinuteList(minute) }
            else { setMinuteType("specific"); setMinuteValue(minute) }

            // Saat
            if (hour === "*") setHourType("every")
            else if (hour.startsWith("*/")) { setHourType("step"); setHourStep(hour.substring(2)) }
            else if (hour.includes("-")) { setHourType("range"); const [s, e] = hour.split('-'); setHourStart(s); setHourEnd(e) }
            else if (hour.includes(",")) { setHourType("list"); setHourList(hour) }
            else { setHourType("specific"); setHourValue(hour) }

            // Gün
            if (day === "*") setDayType("every")
            else if (day.startsWith("*/")) { setDayType("step"); setDayStep(day.substring(2)) }
            else if (day.includes("-")) { setDayType("range"); const [s, e] = day.split('-'); setDayStart(s); setDayEnd(e) }
            else if (day.includes(",")) { setDayType("list"); setDayList(day) }
            else { setDayType("specific"); setDayValue(day) }

            // Ay
            if (month === "*") setMonthType("every")
            else if (month.startsWith("*/")) { setMonthType("step"); setMonthStep(month.substring(2)) }
            else if (month.includes("-")) { setMonthType("range"); const [s, e] = month.split('-'); setMonthStart(s); setMonthEnd(e) }
            else if (month.includes(",")) { setMonthType("list"); setMonthList(month) }
            else { setMonthType("specific"); setMonthValue(month) }

            // Hafta Günü
            if (weekDay === "*") setWeekDayType("every")
            else if (weekDay.startsWith("*/")) { setWeekDayType("step"); setWeekDayStep(weekDay.substring(2)) }
            else if (weekDay.includes("-")) { setWeekDayType("range"); const [s, e] = weekDay.split('-'); setWeekDayStart(s); setWeekDayEnd(e) }
            else if (weekDay.includes(",")) {
                const days = weekDay.split(',').map(Number)
                if (days.every(d => !isNaN(d))) {
                    setWeekDayType("selected")
                    setSelectedDays(days)
                } else {
                    setWeekDayType("list")
                    setWeekDayList(weekDay)
                }
            }
            else { setWeekDayType("specific"); setWeekDayValue(weekDay) }

            const description = generateDescription(t, minute, hour, day, month, weekDay)
            setHumanReadable(description)
            setStatus({
                type: "ok",
                msg: t.cronExpressionLoaded,
                meta: cron
            })
        }
    }, [t])

    // İlk yükleme - useEffect ile sadece ilk render'da çalışsın
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            generateCron()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyCron = () => {
        if (!cronExpression) {
            showToast(t.noCronExpressionToCopy)
            return
        }
        navigator.clipboard.writeText(cronExpression).then(() => showToast(t.copied))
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

    // Alan seçenekleri
    const fieldOptions = [
        { value: "every", label: t.every },
        { value: "specific", label: t.specific },
        { value: "range", label: t.range },
        { value: "step", label: t.step },
        { value: "rangeStep", label: t.rangeStep },
        { value: "list", label: t.list },
    ]

    const weekDayOptions = [
        ...fieldOptions,
        { value: "selected", label: t.selectedDays },
    ]

    return (
        <div className="space-y-4">
            {/* Presets */}
            <div className="flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                    <Button variant={selectedPreset === preset.cron ? "secondary" : "outline"}
                        key={preset.cron}
                        onClick={() => applyPreset(preset.cron)}
                        className="text-[10px]"
                        title={preset.description}
                    >
                        {preset.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={generateCron}
                    
                >
                    {t.generate}
                </Button>
                <Button variant="outline"
                    onClick={copyCron}
                    
                >
                    {t.copy}
                </Button>
                <Button variant="outline"
                    onClick={() => {
                        applyPreset("* * * * *")
                        setSelectedPreset("")
                    }}
                    
                >
                    {t.reset}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto font-mono text-[10px]">{status.meta}</span>}
            </div>

            {/* Cron Expression Display */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.cronExpression3}</span>
                    <span className="text-xs text-muted-foreground/80">{t.minuteHourDayMonthWeekday}</span>
                </CardHeader>
                <div className="p-4 flex items-center justify-between">
          <span className="text-lg font-mono text-warning break-all">
            {cronExpression || "* * * * *"}
          </span>
                    <Button variant="outline" size="xs"
                        onClick={copyCron}
                        className="shrink-0 ml-2"
                    >
                        📋
                    </Button>
                </div>
            </Card>

            {/* Human Readable */}
            {humanReadable && (
                <div className="bg-success/10 border border-success/20 rounded-xl p-3">
                    <div className="text-xs text-muted-foreground">{t.description}</div>
                    <div className="text-sm font-medium text-success mt-0.5">
                        {humanReadable}
                    </div>
                </div>
            )}

            {/* Minute */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.minute059}</span>
                </div>
                <div className="p-4">
                    <NativeSelect
                        value={minuteType}
                        onChange={(e) => setMinuteType(e.target.value)}
                        
                    >
                        {fieldOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {minuteType === "specific" && (
                            <Input
                                type="number"
                                min="0"
                                max="59"
                                value={minuteValue}
                                onChange={(e) => setMinuteValue(e.target.value)}
                                className="w-20 text-sm"
                                placeholder="0"
                            />
                        )}
                        {minuteType === "range" && (
                            <>
                                <Input type="number" min="0" max="59" value={minuteStart} onChange={(e) => setMinuteStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="59" value={minuteEnd} onChange={(e) => setMinuteEnd(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {minuteType === "step" && (
                            <Input type="number" min="1" max="59" value={minuteStep} onChange={(e) => setMinuteStep(e.target.value)} className="w-20 text-sm" />
                        )}
                        {minuteType === "rangeStep" && (
                            <>
                                <Input type="number" min="0" max="59" value={minuteStart} onChange={(e) => setMinuteStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="59" value={minuteEnd} onChange={(e) => setMinuteEnd(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">/</span>
                                <Input type="number" min="1" max="59" value={minuteStep} onChange={(e) => setMinuteStep(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {minuteType === "list" && (
                            <Input
                                type="text"
                                value={minuteList}
                                onChange={(e) => setMinuteList(e.target.value)}
                                className="flex-1 min-w-[100px] text-sm"
                                placeholder="0,15,30,45"
                            />
                        )}
                    </div>
                </div>
            </Card>

            {/* Hour */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.hour023}</span>
                </div>
                <div className="p-4">
                    <NativeSelect
                        value={hourType}
                        onChange={(e) => setHourType(e.target.value)}
                        
                    >
                        {fieldOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {hourType === "specific" && (
                            <Input type="number" min="0" max="23" value={hourValue} onChange={(e) => setHourValue(e.target.value)} className="w-20 text-sm" placeholder="0" />
                        )}
                        {hourType === "range" && (
                            <>
                                <Input type="number" min="0" max="23" value={hourStart} onChange={(e) => setHourStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="23" value={hourEnd} onChange={(e) => setHourEnd(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {hourType === "step" && (
                            <Input type="number" min="1" max="23" value={hourStep} onChange={(e) => setHourStep(e.target.value)} className="w-20 text-sm" />
                        )}
                        {hourType === "rangeStep" && (
                            <>
                                <Input type="number" min="0" max="23" value={hourStart} onChange={(e) => setHourStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="23" value={hourEnd} onChange={(e) => setHourEnd(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">/</span>
                                <Input type="number" min="1" max="23" value={hourStep} onChange={(e) => setHourStep(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {hourType === "list" && (
                            <Input type="text" value={hourList} onChange={(e) => setHourList(e.target.value)} className="flex-1 min-w-[100px] text-sm" placeholder="0,6,12,18" />
                        )}
                    </div>
                </div>
            </Card>

            {/* Day of Month */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.day131}</span>
                </div>
                <div className="p-4">
                    <NativeSelect
                        value={dayType}
                        onChange={(e) => setDayType(e.target.value)}
                        
                    >
                        {fieldOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {dayType === "specific" && (
                            <Input type="number" min="1" max="31" value={dayValue} onChange={(e) => setDayValue(e.target.value)} className="w-20 text-sm" placeholder="1" />
                        )}
                        {dayType === "range" && (
                            <>
                                <Input type="number" min="1" max="31" value={dayStart} onChange={(e) => setDayStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="1" max="31" value={dayEnd} onChange={(e) => setDayEnd(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {dayType === "step" && (
                            <Input type="number" min="1" max="31" value={dayStep} onChange={(e) => setDayStep(e.target.value)} className="w-20 text-sm" />
                        )}
                        {dayType === "rangeStep" && (
                            <>
                                <Input type="number" min="1" max="31" value={dayStart} onChange={(e) => setDayStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="1" max="31" value={dayEnd} onChange={(e) => setDayEnd(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">/</span>
                                <Input type="number" min="1" max="31" value={dayStep} onChange={(e) => setDayStep(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {dayType === "list" && (
                            <Input type="text" value={dayList} onChange={(e) => setDayList(e.target.value)} className="flex-1 min-w-[100px] text-sm" placeholder="1,15" />
                        )}
                    </div>
                </div>
            </Card>

            {/* Month */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.month112}</span>
                </div>
                <div className="p-4">
                    <NativeSelect
                        value={monthType}
                        onChange={(e) => setMonthType(e.target.value)}
                        
                    >
                        {fieldOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {monthType === "specific" && (
                            <Input type="number" min="1" max="12" value={monthValue} onChange={(e) => setMonthValue(e.target.value)} className="w-20 text-sm" placeholder="1" />
                        )}
                        {monthType === "range" && (
                            <>
                                <Input type="number" min="1" max="12" value={monthStart} onChange={(e) => setMonthStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="1" max="12" value={monthEnd} onChange={(e) => setMonthEnd(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {monthType === "step" && (
                            <Input type="number" min="1" max="12" value={monthStep} onChange={(e) => setMonthStep(e.target.value)} className="w-20 text-sm" />
                        )}
                        {monthType === "rangeStep" && (
                            <>
                                <Input type="number" min="1" max="12" value={monthStart} onChange={(e) => setMonthStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="1" max="12" value={monthEnd} onChange={(e) => setMonthEnd(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">/</span>
                                <Input type="number" min="1" max="12" value={monthStep} onChange={(e) => setMonthStep(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {monthType === "list" && (
                            <Input type="text" value={monthList} onChange={(e) => setMonthList(e.target.value)} className="flex-1 min-w-[100px] text-sm" placeholder="1,6,12" />
                        )}
                    </div>
                </div>
            </Card>

            {/* Day of Week */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.dayOfWeek06}</span>
                </div>
                <div className="p-4">
                    <NativeSelect
                        value={weekDayType}
                        onChange={(e) => setWeekDayType(e.target.value)}
                        
                    >
                        {weekDayOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        {weekDayType === "specific" && (
                            <Input type="number" min="0" max="6" value={weekDayValue} onChange={(e) => setWeekDayValue(e.target.value)} className="w-20 text-sm" placeholder="0" />
                        )}
                        {weekDayType === "range" && (
                            <>
                                <Input type="number" min="0" max="6" value={weekDayStart} onChange={(e) => setWeekDayStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="6" value={weekDayEnd} onChange={(e) => setWeekDayEnd(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {weekDayType === "step" && (
                            <Input type="number" min="1" max="6" value={weekDayStep} onChange={(e) => setWeekDayStep(e.target.value)} className="w-20 text-sm" />
                        )}
                        {weekDayType === "rangeStep" && (
                            <>
                                <Input type="number" min="0" max="6" value={weekDayStart} onChange={(e) => setWeekDayStart(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">-</span>
                                <Input type="number" min="0" max="6" value={weekDayEnd} onChange={(e) => setWeekDayEnd(e.target.value)} className="w-16 text-sm" />
                                <span className="text-muted-foreground/80">/</span>
                                <Input type="number" min="1" max="6" value={weekDayStep} onChange={(e) => setWeekDayStep(e.target.value)} className="w-16 text-sm" />
                            </>
                        )}
                        {weekDayType === "list" && (
                            <Input type="text" value={weekDayList} onChange={(e) => setWeekDayList(e.target.value)} className="flex-1 min-w-[100px] text-sm" placeholder="0,1,2,3,4,5,6" />
                        )}
                        {weekDayType === "selected" && (
                            <div className="flex flex-wrap gap-1">
                                {DAYS_OF_WEEK.map((day) => (
                                    <Button variant={selectedDays.includes(day.number) ? "secondary" : "outline"} size="xs"
                                        key={day.number}
                                        onClick={() => {
                                            setSelectedDays(prev =>
                                                prev.includes(day.number)
                                                    ? prev.filter(d => d !== day.number)
                                                    : [...prev, day.number]
                                            )
                                        }}
                                        
                                    >
                                        {day.short}
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </Card>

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
                        <br />{t.n0Sunday1Monday6}
                    </div>
                </div>
            </Card>

        </div>
    )
}