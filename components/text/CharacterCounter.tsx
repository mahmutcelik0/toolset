"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = `Merhaba Dünya! Bu bir karakter sayacı test metnidir.
Bu metin, karakter sayısını, boşluk sayısını ve diğer istatistikleri göstermek için kullanılmaktadır.
1234567890
!@#$%^&*()
Merhaba`

interface CharStats {
    totalChars: number
    charsNoSpaces: number
    letters: number
    digits: number
    spaces: number
    punctuation: number
    specialChars: number
    lines: number
    words: number
    bytes: number
    characterFrequency: Record<string, number>
    mostUsedChar: string
    leastUsedChar: string
}

export default function CharacterCounter() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [stats, setStats] = useState<CharStats | null>(null)
    const [status, setStatus] = useState<{
        type: "idle" | "ok" | "error"
        msg: string
    }>({
        type: "idle",
        msg: "Metin girin veya yapıştırın"
    })
    const [toast, setToast] = useState<string>("")
    const [showFrequency, setShowFrequency] = useState<boolean>(true)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Karakter istatistiklerini hesapla
    const calculateStats = useCallback((text: string): CharStats => {
        // Temel istatistikler
        const totalChars = text.length
        const charsNoSpaces = text.replace(/\s/g, '').length
        const lines = text.split('\n').length
        const words = text.match(/[a-zA-ZğüşıöçĞÜŞİÖÇ0-9]+/g)?.length || 0

        // Karakter kategorileri
        let letters = 0
        let digits = 0
        let spaces = 0
        let punctuation = 0
        let specialChars = 0

        const punctuationSet = new Set(['.', ',', '!', '?', ';', ':', '"', "'", '`', '(', ')', '[', ']', '{', '}', '…', '—', '–'])

        for (const char of text) {
            if (char === ' ') {
                spaces++
            } else if (/[a-zA-ZğüşıöçĞÜŞİÖÇ]/.test(char)) {
                letters++
            } else if (/[0-9]/.test(char)) {
                digits++
            } else if (punctuationSet.has(char)) {
                punctuation++
            } else {
                specialChars++
            }
        }

        // Byte boyutu (UTF-8)
        const encoder = new TextEncoder()
        const bytes = encoder.encode(text).length

        // Karakter frekansı
        const charFreq: Record<string, number> = {}
        for (const char of text) {
            if (char.trim()) {
                charFreq[char] = (charFreq[char] || 0) + 1
            }
        }

        // En çok ve en az kullanılan karakter
        let mostUsedChar = ""
        let leastUsedChar = ""
        let maxCount = 0
        let minCount = Infinity

        for (const [char, count] of Object.entries(charFreq)) {
            if (count > maxCount) {
                maxCount = count
                mostUsedChar = char
            }
            if (count < minCount) {
                minCount = count
                leastUsedChar = char
            }
        }

        return {
            totalChars,
            charsNoSpaces,
            letters,
            digits,
            spaces,
            punctuation,
            specialChars,
            lines,
            words,
            bytes,
            characterFrequency: charFreq,
            mostUsedChar,
            leastUsedChar
        }
    }, [])

    // Metin değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => {
            if (val.trim()) {
                const result = calculateStats(val)
                setStats(result)
                setStatus({
                    type: "ok",
                    msg: `✅ ${result.totalChars} karakter, ${result.words} kelime`
                })
            } else {
                setStats(null)
                setStatus({
                    type: "idle",
                    msg: "Metin girin veya yapıştırın"
                })
            }
        }, 300)
    }, [calculateStats])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            const result = calculateStats(SAMPLE_TEXT)
            setStats(result)
            setStatus({
                type: "ok",
                msg: `✅ ${result.totalChars} karakter, ${result.words} kelime`
            })
        }
    }, [calculateStats])

    // Toast
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala
    const copyStats = () => {
        if (!stats) {
            showToast("Kopyalanacak istatistik yok")
            return
        }
        const text = `
Toplam Karakter: ${stats.totalChars}
Karakter (boşluksuz): ${stats.charsNoSpaces}
Harf: ${stats.letters}
Rakam: ${stats.digits}
Boşluk: ${stats.spaces}
Noktalama: ${stats.punctuation}
Özel Karakter: ${stats.specialChars}
Satır: ${stats.lines}
Kelime: ${stats.words}
Byte: ${stats.bytes}
En Çok Kullanılan: "${stats.mostUsedChar}" (${stats.characterFrequency[stats.mostUsedChar] || 0} kez)
En Az Kullanılan: "${stats.leastUsedChar}" (${stats.characterFrequency[stats.leastUsedChar] || 0} kez)
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast("Kopyalandı ✓"))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            if (text.trim()) {
                const result = calculateStats(text)
                setStats(result)
                setStatus({
                    type: "ok",
                    msg: `✅ ${result.totalChars} karakter, ${result.words} kelime`
                })
            }
        } catch {
            showToast("Pano okunamadı")
        }
    }

    // Temizle
    const doClear = () => {
        setInput("")
        setStats(null)
        setStatus({
            type: "idle",
            msg: "Metin girin veya yapıştırın"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        const result = calculateStats(SAMPLE_TEXT)
        setStats(result)
        setStatus({
            type: "ok",
            msg: `✅ ${result.totalChars} karakter, ${result.words} kelime`
        })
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

    // Ana istatistik kartları
    const statCards = stats ? [
        { label: "Toplam Karakter", value: stats.totalChars, icon: "📝" },
        { label: "Karakter (boşluksuz)", value: stats.charsNoSpaces, icon: "🔤" },
        { label: "Harf", value: stats.letters, icon: "📖" },
        { label: "Rakam", value: stats.digits, icon: "🔢" },
        { label: "Boşluk", value: stats.spaces, icon: "␣" },
        { label: "Noktalama", value: stats.punctuation, icon: "❓" },
        { label: "Özel Karakter", value: stats.specialChars, icon: "⚡" },
        { label: "Satır", value: stats.lines, icon: "📄" },
        { label: "Kelime", value: stats.words, icon: "📝" },
        { label: "Byte", value: stats.bytes, icon: "💾" },
    ] : []

    // Renkli kartlar için renk paleti
    const cardColors = [
        "border-indigo-500/30",
        "border-emerald-500/30",
        "border-blue-500/30",
        "border-purple-500/30",
        "border-pink-500/30",
        "border-orange-500/30",
        "border-cyan-500/30",
        "border-teal-500/30",
        "border-rose-500/30",
        "border-amber-500/30",
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={doClear}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Temizle
                </button>
                <button
                    onClick={doLoadSample}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Örnek yükle
                </button>
                <button
                    onClick={copyStats}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    İstatistikleri Kopyala
                </button>
                <button
                    onClick={() => setShowFrequency(!showFrequency)}
                    className={`h-8 px-4 border text-sm rounded-lg transition-colors ${
                        showFrequency
                            ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-300"
                            : "bg-white/5 hover:bg-white/10 border-white/10 text-white/60"
                    }`}
                >
                    {showFrequency ? "📊 Frekansı Gizle" : "📊 Frekansı Göster"}
                </button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
            </div>

            {/* Editor */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Metin Girişi</span>
                    <button
                        onClick={handlePaste}
                        className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                    >
                        Yapıştır
                    </button>
                </div>
                <textarea
                    value={input}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder="Metin girin veya yapıştırın..."
                    spellCheck={false}
                    className="w-full min-h-64 p-4 font-mono text-sm leading-relaxed bg-transparent text-white resize-none outline-none placeholder:text-white/20"
                />
            </div>

            {/* Stats Cards */}
            {stats && (
                <>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                        {statCards.map((card, index) => (
                            <div
                                key={index}
                                className={`bg-[#1a1d27] border ${cardColors[index % cardColors.length]} rounded-xl p-4 text-center`}
                            >
                                <div className="text-2xl mb-1">{card.icon}</div>
                                <div className="text-2xl font-bold text-white">{card.value}</div>
                                <div className="text-xs text-white/40 mt-1">{card.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* En Çok/En Az Kullanılan Karakter */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-[#1a1d27] border border-emerald-500/20 rounded-xl p-4">
                            <div className="text-xs text-white/40">En Çok Kullanılan Karakter</div>
                            <div className="flex items-center gap-3 mt-1">
                <span className="text-3xl font-mono text-emerald-400">
                  {stats.mostUsedChar || "-"}
                </span>
                                <span className="text-sm text-white/40">
                  {stats.mostUsedChar && stats.characterFrequency[stats.mostUsedChar]} kez
                </span>
                            </div>
                        </div>
                        <div className="bg-[#1a1d27] border border-amber-500/20 rounded-xl p-4">
                            <div className="text-xs text-white/40">En Az Kullanılan Karakter</div>
                            <div className="flex items-center gap-3 mt-1">
                <span className="text-3xl font-mono text-amber-400">
                  {stats.leastUsedChar || "-"}
                </span>
                                <span className="text-sm text-white/40">
                  {stats.leastUsedChar && stats.characterFrequency[stats.leastUsedChar]} kez
                </span>
                            </div>
                        </div>
                    </div>

                    {/* Karakter Frekansı */}
                    {showFrequency && Object.keys(stats.characterFrequency).length > 0 && (
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                            <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                                <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Karakter Frekansı</span>
                                <span className="text-xs text-white/30">{Object.keys(stats.characterFrequency).length} benzersiz karakter</span>
                            </div>
                            <div className="p-4 max-h-64 overflow-auto">
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .map(([char, count]) => {
                                            // Karakteri güvenli göster
                                            const displayChar = char === ' ' ? '␣' : char === '\n' ? '↵' : char === '\t' ? '→' : char
                                            return (
                                                <div key={char} className="flex items-center justify-between bg-white/5 px-3 py-2 rounded-lg">
                                                    <span className="font-mono text-white/80 text-lg">{displayChar}</span>
                                                    <span className="text-yellow-300 font-mono text-sm ml-2">{count}</span>
                                                </div>
                                            )
                                        })}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Karakter Dağılımı Grafiği (bar chart) */}
                    {showFrequency && Object.keys(stats.characterFrequency).length > 0 && (
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                            <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                                <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Karakter Dağılımı</span>
                            </div>
                            <div className="p-4">
                                <div className="space-y-1">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 20)
                                        .map(([char, count]) => {
                                            const maxCount = Math.max(...Object.values(stats.characterFrequency))
                                            const percentage = (count / maxCount) * 100
                                            const displayChar = char === ' ' ? '␣' : char === '\n' ? '↵' : char === '\t' ? '→' : char
                                            return (
                                                <div key={char} className="flex items-center gap-2">
                                                    <span className="w-8 text-center font-mono text-white/60 text-sm">{displayChar}</span>
                                                    <div className="flex-1 h-5 bg-white/5 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-300"
                                                            style={{ width: `${Math.max(1, percentage)}%` }}
                                                        />
                                                    </div>
                                                    <span className="w-8 text-right font-mono text-white/40 text-sm">{count}</span>
                                                </div>
                                            )
                                        })}
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Karakter Sayacı Bilgisi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📝 Toplam Karakter</span>
                        <br />Tüm karakterler (boşluk ve satır sonu dahil)
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔤 Harf / Rakam</span>
                        <br />Alfabetik ve sayısal karakterler
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📊 Frekans</span>
                        <br />Her karakterin kullanım sıklığı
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