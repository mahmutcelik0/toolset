"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = `Merhaba Dünya! Bu bir kelime sayacı test metnidir.
Bu metin, kelime sayısını, karakter sayısını ve diğer istatistikleri göstermek için kullanılmaktadır.
1234567890
!@#$%^&*()
Merhaba`

type CountMode = "all" | "words" | "characters" | "sentences" | "paragraphs"

interface WordStats {
    wordCount: number
    charCount: number
    charCountNoSpaces: number
    sentenceCount: number
    paragraphCount: number
    uniqueWords: number
    longestWord: string
    shortestWord: string
    avgWordLength: number
    characterFrequency: Record<string, number>
    wordFrequency: Record<string, number>
}

export default function WordCounter() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [stats, setStats] = useState<WordStats | null>(null)
    const [selectedMode, setSelectedMode] = useState<CountMode>("all")
    const [status, setStatus] = useState<{
        type: "idle" | "ok" | "error"
        msg: string
    }>({
        type: "idle",
        msg: "Metin girin veya yapıştırın"
    })
    const [toast, setToast] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Kelime istatistiklerini hesapla
    const calculateStats = useCallback((text: string): WordStats => {
        // Temiz metin (noktalama işaretlerini ayır)
        const cleanText = text.replace(/[.,!?;:()"'`]/g, ' ')

        // Kelimeler
        const words = cleanText.toLowerCase().match(/[a-zA-ZğüşıöçĞÜŞİÖÇ0-9]+/g) || []
        const uniqueWords = new Set(words)

        // Cümleler
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

        // Paragraflar
        const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0)

        // Karakterler (boşluksuz)
        const charNoSpaces = text.replace(/\s/g, '')

        // En uzun ve en kısa kelime
        let longestWord = ""
        let shortestWord = ""

        if (words.length > 0) {
            longestWord = words.reduce((a, b) => a.length >= b.length ? a : b)
            shortestWord = words.reduce((a, b) => a.length <= b.length ? a : b)
        }

        // Ortalama kelime uzunluğu
        const avgWordLength = words.length > 0
            ? words.reduce((sum, w) => sum + w.length, 0) / words.length
            : 0

        // Karakter frekansı
        const charFreq: Record<string, number> = {}
        for (const char of text) {
            if (char.trim()) {
                charFreq[char] = (charFreq[char] || 0) + 1
            }
        }

        // Kelime frekansı
        const wordFreq: Record<string, number> = {}
        for (const word of words) {
            wordFreq[word] = (wordFreq[word] || 0) + 1
        }

        return {
            wordCount: words.length,
            charCount: text.length,
            charCountNoSpaces: charNoSpaces.length,
            sentenceCount: sentences.length,
            paragraphCount: paragraphs.length,
            uniqueWords: uniqueWords.size,
            longestWord,
            shortestWord,
            avgWordLength,
            characterFrequency: charFreq,
            wordFrequency: wordFreq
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
                    msg: `✅ ${result.wordCount} kelime, ${result.charCount} karakter`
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
                msg: `✅ ${result.wordCount} kelime, ${result.charCount} karakter`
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
Kelime Sayısı: ${stats.wordCount}
Karakter Sayısı: ${stats.charCount}
Karakter (boşluksuz): ${stats.charCountNoSpaces}
Cümle Sayısı: ${stats.sentenceCount}
Paragraf Sayısı: ${stats.paragraphCount}
Benzersiz Kelime: ${stats.uniqueWords}
En Uzun Kelime: ${stats.longestWord}
En Kısa Kelime: ${stats.shortestWord}
Ortalama Kelime Uzunluğu: ${stats.avgWordLength.toFixed(1)}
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
                    msg: `✅ ${result.wordCount} kelime, ${result.charCount} karakter`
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
            msg: `✅ ${result.wordCount} kelime, ${result.charCount} karakter`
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
        { label: "Kelime", value: stats.wordCount, icon: "📝" },
        { label: "Karakter", value: stats.charCount, icon: "🔤" },
        { label: "Karakter (boşluksuz)", value: stats.charCountNoSpaces, icon: "📏" },
        { label: "Cümle", value: stats.sentenceCount, icon: "📄" },
        { label: "Paragraf", value: stats.paragraphCount, icon: "📑" },
        { label: "Benzersiz Kelime", value: stats.uniqueWords, icon: "⭐" },
    ] : []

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
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                        {statCards.map((card, index) => (
                            <div key={index} className="bg-[#1a1d27] border border-white/8 rounded-xl p-4 text-center">
                                <div className="text-2xl mb-1">{card.icon}</div>
                                <div className="text-2xl font-bold text-white">{card.value}</div>
                                <div className="text-xs text-white/40 mt-1">{card.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Ek Bilgiler */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-4">
                            <div className="text-xs text-white/40">En Uzun Kelime</div>
                            <div className="text-lg font-mono text-yellow-300 mt-1 break-all">
                                {stats.longestWord || "-"}
                            </div>
                        </div>
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-4">
                            <div className="text-xs text-white/40">En Kısa Kelime</div>
                            <div className="text-lg font-mono text-yellow-300 mt-1 break-all">
                                {stats.shortestWord || "-"}
                            </div>
                        </div>
                    </div>

                    <div className="bg-[#1a1d27] border border-white/8 rounded-xl p-4">
                        <div className="text-xs text-white/40">Ortalama Kelime Uzunluğu</div>
                        <div className="text-lg font-mono text-emerald-400 mt-1">
                            {stats.avgWordLength.toFixed(1)} karakter
                        </div>
                    </div>

                    {/* Kelime Frekansı */}
                    {Object.keys(stats.wordFrequency).length > 0 && (
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                            <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                                <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Kelime Frekansı</span>
                                <span className="text-xs text-white/30">{Object.keys(stats.wordFrequency).length} benzersiz kelime</span>
                            </div>
                            <div className="p-4 max-h-48 overflow-auto">
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(stats.wordFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 50)
                                        .map(([word, count]) => (
                                            <span key={word} className="inline-flex items-center gap-1 bg-white/5 px-2 py-1 rounded text-xs">
                        <span className="text-white/70">{word}</span>
                        <span className="text-yellow-300 font-mono">{count}</span>
                      </span>
                                        ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Karakter Frekansı */}
                    {Object.keys(stats.characterFrequency).length > 0 && (
                        <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                            <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                                <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Karakter Frekansı</span>
                                <span className="text-xs text-white/30">{Object.keys(stats.characterFrequency).length} benzersiz karakter</span>
                            </div>
                            <div className="p-4 max-h-48 overflow-auto">
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(stats.characterFrequency)
                                        .sort((a, b) => b[1] - a[1])
                                        .slice(0, 50)
                                        .map(([char, count]) => (
                                            <span key={char} className="inline-flex items-center gap-1 bg-white/5 px-2 py-1 rounded text-xs">
                        <span className="text-white/70 font-mono">{char}</span>
                        <span className="text-yellow-300 font-mono">{count}</span>
                      </span>
                                        ))}
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Kelime Sayacı Bilgisi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📝 Kelime</span>
                        <br />Boşluklarla ayrılmış kelime grupları
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔤 Karakter</span>
                        <br />Tüm karakterler (boşluk dahil)
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📄 Cümle</span>
                        <br />., !, ? ile sonlanan gruplar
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