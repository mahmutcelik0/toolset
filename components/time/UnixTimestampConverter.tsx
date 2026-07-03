"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TIMESTAMP = Math.floor(Date.now() / 1000)
const SAMPLE_DATE = new Date().toISOString().slice(0, 16)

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

export default function UnixTimestampConverter() {
    const [timestampInput, setTimestampInput] = useState<string>(String(SAMPLE_TIMESTAMP))
    const [dateInput, setDateInput] = useState<string>(SAMPLE_DATE)
    const [mode, setMode] = useState<"timestamp-to-date" | "date-to-timestamp">("timestamp-to-date")
    const [result, setResult] = useState<TimestampInfo | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Unix timestamp girin veya tarih seçin"
    })
    const [toast, setToast] = useState<string>("")
    const [isLive, setIsLive] = useState<boolean>(true)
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

        let relative = ""
        const isFuture = diffMs > 0

        if (Math.abs(diffSeconds) < 60) {
            relative = "just now"
        } else if (Math.abs(diffMinutes) < 60) {
            relative = `${diffMinutes} ${isFuture ? 'from now' : 'ago'}`
        } else if (Math.abs(diffHours) < 24) {
            relative = `${diffHours} ${isFuture ? 'from now' : 'ago'}`
        } else if (Math.abs(diffDays) < 7) {
            relative = `${diffDays} ${isFuture ? 'from now' : 'ago'}`
        } else if (Math.abs(diffWeeks) < 4) {
            relative = `${diffWeeks} ${isFuture ? 'from now' : 'ago'}`
        } else if (Math.abs(diffMonths) < 12) {
            relative = `${diffMonths} ${isFuture ? 'from now' : 'ago'}`
        } else {
            relative = `${diffYears} ${isFuture ? 'from now' : 'ago'}`
        }

        const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

        return {
            timestamp: ts,
            date,
            iso: date.toISOString(),
            local: date.toLocaleString(),
            utc: date.toUTCString(),
            relative,
            dayOfWeek: dayNames[date.getDay()],
            dayOfYear,
            weekNumber,
            isLeapYear: (date.getFullYear() % 4 === 0 && date.getFullYear() % 100 !== 0) || (date.getFullYear() % 400 === 0),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
        }
    }, [])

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
                    msg: "❌ Geçersiz timestamp. Lütfen pozitif bir sayı girin."
                })
                return
            }

            const info = timestampToDate(ts)
            if (!info) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: "❌ Geçersiz timestamp"
                })
                return
            }

            setResult(info)
            setStatus({
                type: "ok",
                msg: "✅ Timestamp başarıyla dönüştürüldü",
                meta: info.local
            })
        } else {
            if (!dateInput) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: "❌ Lütfen bir tarih seçin"
                })
                return
            }

            const ts = dateToTimestamp(dateInput)
            if (ts === null) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: "❌ Geçersiz tarih"
                })
                return
            }

            const info = timestampToDate(ts)
            if (!info) {
                setResult(null)
                setStatus({
                    type: "error",
                    msg: "❌ Geçersiz tarih"
                })
                return
            }

            setResult(info)
            setTimestampInput(String(ts))
            setStatus({
                type: "ok",
                msg: "✅ Tarih başarıyla timestamp'e dönüştürüldü",
                meta: `${ts}`
            })
        }
    }, [timestampToDate, dateToTimestamp])

    // Input değişiklikleri
    const onTimestampChange = useCallback((val: string) => {
        setTimestampInput(val)
        if (mode === "timestamp-to-date") {
            convert("timestamp-to-date", val, dateInput)
        }
    }, [mode, dateInput, convert])

    const onDateChange = useCallback((val: string) => {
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
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala
    const copyResult = (text: string) => {
        navigator.clipboard.writeText(text).then(() => showToast("Kopyalandı ✓"))
    }

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-emerald-400"
        if (status.type === "error") return "bg-red-400"
        return "bg-white/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-emerald-400"
        if (status.type === "error") return "text-red-400"
        return "text-white/40"
    }

    // Format number with commas
    const formatNumber = (num: number) => {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")
    }

    return (
        <div className="space-y-4">
            {/* Mode selector */}
            <div className="flex flex-wrap gap-2">
                <button
                    onClick={() => onModeChange("timestamp-to-date")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        mode === "timestamp-to-date"
                            ? "bg-indigo-500 text-white"
                            : "bg-white/5 hover:bg-white/10 text-white/60"
                    }`}
                >
                    ⏱️ Timestamp → Tarih
                </button>
                <button
                    onClick={() => onModeChange("date-to-timestamp")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        mode === "date-to-timestamp"
                            ? "bg-indigo-500 text-white"
                            : "bg-white/5 hover:bg-white/10 text-white/60"
                    }`}
                >
                    📅 Tarih → Timestamp
                </button>
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={() => {
                        const now = Math.floor(Date.now() / 1000)
                        setTimestampInput(String(now))
                        if (mode === "timestamp-to-date") {
                            convert("timestamp-to-date", String(now), dateInput)
                        }
                    }}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Şimdi
                </button>
                <button
                    onClick={() => setIsLive(!isLive)}
                    className={`h-8 px-4 border text-sm rounded-lg transition-colors ${
                        isLive
                            ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-300"
                            : "bg-white/5 hover:bg-white/10 border-white/10 text-white/60"
                    }`}
                >
                    {isLive ? "⏸️ Canlı" : "▶️ Canlı"}
                </button>
                <div className="w-px h-5 bg-white/10" />
                <button
                    onClick={() => {
                        setTimestampInput("")
                        setDateInput("")
                        setResult(null)
                        setStatus({
                            type: "idle",
                            msg: "Unix timestamp girin veya tarih seçin"
                        })
                    }}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Temizle
                </button>
            </div>

            {/* Input */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {mode === "timestamp-to-date" ? (
                    <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Unix Timestamp</span>
                            <span className="text-xs text-white/30">saniye cinsinden</span>
                        </div>
                        <input
                            type="number"
                            value={timestampInput}
                            onChange={(e) => onTimestampChange(e.target.value)}
                            placeholder="1700000000"
                            className="w-full p-4 font-mono text-sm bg-transparent text-white outline-none placeholder:text-white/20"
                        />
                    </div>
                ) : (
                    <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Tarih / Saat</span>
                            <span className="text-xs text-white/30">yerel saat</span>
                        </div>
                        <input
                            type="datetime-local"
                            value={dateInput}
                            onChange={(e) => onDateChange(e.target.value)}
                            className="w-full p-4 font-mono text-sm bg-transparent text-white outline-none [color-scheme:dark]"
                        />
                    </div>
                )}

                {/* Result Preview */}
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">
              {mode === "timestamp-to-date" ? "Tarih" : "Timestamp"}
            </span>
                        <button
                            onClick={() => {
                                if (result) {
                                    const text = mode === "timestamp-to-date"
                                        ? result.local
                                        : String(result.timestamp)
                                    copyResult(text)
                                }
                            }}
                            className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                        >
                            Kopyala
                        </button>
                    </div>
                    <div className="p-4 font-mono text-sm text-yellow-300 break-all">
                        {result ? (
                            mode === "timestamp-to-date" ? result.local : String(result.timestamp)
                        ) : (
                            <span className="text-white/30">Sonuç burada görünecek...</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Result Details */}
            {result && (
                <div className="space-y-3">
                    {/* Quick Info Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-3 text-center">
                            <div className="text-xs text-white/40">Timestamp</div>
                            <div className="text-sm font-mono text-yellow-300 mt-1">{formatNumber(result.timestamp)}</div>
                        </div>
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-3 text-center">
                            <div className="text-xs text-white/40">Relative</div>
                            <div className="text-sm font-mono text-emerald-300 mt-1">{result.relative}</div>
                        </div>
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-3 text-center">
                            <div className="text-xs text-white/40">Day of Week</div>
                            <div className="text-sm font-mono text-blue-300 mt-1">{result.dayOfWeek}</div>
                        </div>
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-3 text-center">
                            <div className="text-xs text-white/40">Week Number</div>
                            <div className="text-sm font-mono text-purple-300 mt-1">{result.weekNumber}</div>
                        </div>
                    </div>

                    {/* Detailed Info */}
                    <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                        <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Detaylı Bilgi</span>
                        </div>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">UTC</span>
                                <span className="text-white/70 font-mono">{result.utc}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">Local</span>
                                <span className="text-white/70 font-mono">{result.local}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">ISO 8601</span>
                                <span className="text-white/70 font-mono text-sm">{result.iso}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">Timezone</span>
                                <span className="text-white/70 font-mono">{result.timezone}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">Day of Year</span>
                                <span className="text-white/70 font-mono">{result.dayOfYear}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b border-white/5">
                                <span className="text-white/40">Leap Year</span>
                                <span className="text-white/70 font-mono">{result.isLeapYear ? "✅ Yes" : "❌ No"}</span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => copyResult(result.iso)}
                            className="h-8 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white rounded-lg transition-colors"
                        >
                            📋 ISO
                        </button>
                        <button
                            onClick={() => copyResult(result.utc)}
                            className="h-8 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white rounded-lg transition-colors"
                        >
                            📋 UTC
                        </button>
                        <button
                            onClick={() => copyResult(result.local)}
                            className="h-8 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white rounded-lg transition-colors"
                        >
                            📋 Local
                        </button>
                        <button
                            onClick={() => copyResult(String(result.timestamp))}
                            className="h-8 px-3 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white rounded-lg transition-colors"
                        >
                            📋 Timestamp
                        </button>
                    </div>
                </div>
            )}

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Unix Timestamp Bilgisi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">⏱️ Unix Timestamp</span>
                        <br />1 Ocak 1970'ten bu yana geçen saniye
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📅 Epoch</span>
                        <br />1970-01-01 00:00:00 UTC
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🌍 Zaman Dilimi</span>
                        <br />UTC bazlı, yerel saate dönüştürülür
                    </div>
                </div>
            </div>

            {/* Toast */}
            {toast && (
                <div className="fixed bottom-6 right-6 bg-[#22263a] border border-white/10 rounded-lg px-4 py-2 text-sm text-white z-50">
                    {toast}
                </div>
            )}
        </div>
    )
}