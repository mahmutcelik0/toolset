"use client"

import { useState, useCallback, useRef, useEffect } from "react"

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

export default function TimestampGenerator() {
    const [currentTime, setCurrentTime] = useState<Date>(new Date())
    const [result, setResult] = useState<TimestampResult | null>(null)
    const [selectedFormat, setSelectedFormat] = useState<TimestampFormat>("unix")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Zaman damgası oluşturmak için Oluştur butonuna tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const [isLive, setIsLive] = useState<boolean>(true)
    const [timezoneOffset, setTimezoneOffset] = useState<number>(0)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Tüm timestamp formatlarını oluştur
    const generateTimestamps = useCallback((date: Date): TimestampResult => {
        const unix = Math.floor(date.getTime() / 1000)
        const milliseconds = date.getTime()
        const iso = date.toISOString()
        const utc = date.toUTCString()
        const local = date.toLocaleString()

        // RFC 3339 (ISO 8601 with timezone)
        const rfc3339 = date.toISOString().replace('Z', '+00:00')

        // RFC 2822
        const rfc2822 = date.toUTCString().replace('GMT', '+0000')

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
        // Timezone offset uygula
        if (timezoneOffset !== 0) {
            now.setMinutes(now.getMinutes() + timezoneOffset)
        }
        setCurrentTime(now)
        const timestamps = generateTimestamps(now)
        setResult(timestamps)
        setStatus({
            type: "ok",
            msg: "✅ Zaman damgaları oluşturuldu",
            meta: `Unix: ${timestamps.unix}`
        })
    }, [timezoneOffset, generateTimestamps])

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
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala
    const copyResult = (text: string | number) => {
        navigator.clipboard.writeText(String(text)).then(() => showToast("Kopyalandı ✓"))
    }

    // Tümünü kopyala
    const copyAll = () => {
        if (!result) {
            showToast("Kopyalanacak veri yok")
            return
        }
        const text = `
Unix: ${result.unix}
Milliseconds: ${result.milliseconds}
ISO: ${result.iso}
UTC: ${result.utc}
Local: ${result.local}
RFC 3339: ${result.rfc3339}
RFC 2822: ${result.rfc2822}
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast("Tümü kopyalandı ✓"))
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

    // Format display
    const formatDisplay: Record<TimestampFormat, { label: string; description: string; icon: string }> = {
        unix: { label: "Unix", description: "Saniye cinsinden", icon: "⏱️" },
        milliseconds: { label: "Milliseconds", description: "Milisecond cinsinden", icon: "⏱️" },
        iso: { label: "ISO 8601", description: "YYYY-MM-DDTHH:mm:ss.sssZ", icon: "📅" },
        utc: { label: "UTC", description: "GMT zamanı", icon: "🌍" },
        local: { label: "Local", description: "Yerel saat", icon: "🏠" },
        rfc3339: { label: "RFC 3339", description: "YYYY-MM-DDTHH:mm:ss+00:00", icon: "📄" },
        rfc2822: { label: "RFC 2822", description: "Day, DD Mon YYYY HH:mm:ss +0000", icon: "📧" },
    }

    // Format seçenekleri
    const formatOptions: { value: TimestampFormat; label: string; icon: string }[] = [
        { value: "unix", label: "Unix", icon: "⏱️" },
        { value: "milliseconds", label: "Milliseconds", icon: "⏱️" },
        { value: "iso", label: "ISO 8601", icon: "📅" },
        { value: "utc", label: "UTC", icon: "🌍" },
        { value: "local", label: "Local", icon: "🏠" },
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
                <button
                    onClick={generate}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Oluştur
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
                <button
                    onClick={copyAll}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Tümünü Kopyala
                </button>
                <div className="w-px h-5 bg-white/10" />

                {/* Timezone Selector */}
                <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Saat Dilimi:</label>
                    <select
                        value={timezoneOffset}
                        onChange={(e) => setTimezoneOffset(parseInt(e.target.value))}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        {timezoneOptions.map((tz) => (
                            <option key={tz.value} value={tz.value}>{tz.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Format Selector */}
            <div className="flex flex-wrap gap-1.5">
                {formatOptions.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => setSelectedFormat(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            selectedFormat === opt.value
                                ? "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300"
                                : "bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/60"
                        }`}
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Main Result Card */}
            {result && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">
              {formatDisplay[selectedFormat].icon} {formatDisplay[selectedFormat].label}
            </span>
                        <div className="flex gap-1">
                            <span className="text-xs text-white/30">{formatDisplay[selectedFormat].description}</span>
                            <button
                                onClick={() => copyResult(getFormatValue(selectedFormat))}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="p-4 font-mono text-lg text-yellow-300 break-all">
                        {String(getFormatValue(selectedFormat))}
                    </div>
                </div>
            )}

            {/* All Formats */}
            {result && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Tüm Formatlar</span>
                    </div>
                    <div className="p-4 space-y-2 text-sm">
                        {formatOptions.map((opt) => {
                            const value = getFormatValue(opt.value)
                            const displayValue = typeof value === 'number' ? value.toString() : value
                            return (
                                <div key={opt.value} className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-white/40">{opt.icon}</span>
                                        <span className="text-white/50 font-medium">{opt.label}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                    <span className="text-white/70 font-mono text-xs truncate max-w-[200px] md:max-w-xs">
                      {displayValue || "-"}
                    </span>
                                        <button
                                            onClick={() => copyResult(value)}
                                            className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors shrink-0"
                                        >
                                            📋
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Current Time Display */}
            {result && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Geçerli Zaman</span>
                    </div>
                    <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                        <div className="flex justify-between py-1 border-b border-white/5">
                            <span className="text-white/40">Tarih</span>
                            <span className="text-white/70 font-mono">{result.date.toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                            <span className="text-white/40">Saat</span>
                            <span className="text-white/70 font-mono">{result.date.toLocaleTimeString()}</span>
                        </div>
                        <div className="flex justify-between py-1 border-b border-white/5">
                            <span className="text-white/40">Zaman Dilimi</span>
                            <span className="text-white/70 font-mono">
                {timezoneOffset === 0 ? 'UTC' : `UTC${timezoneOffset > 0 ? '+' : ''}${timezoneOffset / 60}`}
              </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Timestamp Formatları</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">⏱️ Unix</span>
                        <br />1 Ocak 1970'ten bu yana geçen saniye
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">⏱️ Milliseconds</span>
                        <br />1 Ocak 1970'ten bu yana geçen milisaniye
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📅 ISO 8601</span>
                        <br />YYYY-MM-DDTHH:mm:ss.sssZ
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🌍 UTC / Local</span>
                        <br />Koordineli evrensel zaman / Yerel saat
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