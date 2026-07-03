"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = `Ahmet Yılmaz
Mehmet Demir
Ayşe Kaya
Ahmet Yılmaz
Mehmet Demir
Zeynep Çelik
Ahmet Yılmaz
Fatma Öz
Mehmet Demir
Ali Can`

type SortOrder = "none" | "asc" | "desc"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function RemoveDuplicateLines() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [caseSensitive, setCaseSensitive] = useState<boolean>(true)
    const [trimLines, setTrimLines] = useState<boolean>(true)
    const [removeEmptyLines, setRemoveEmptyLines] = useState<boolean>(true)
    const [sortOrder, setSortOrder] = useState<SortOrder>("none")
    const [stats, setStats] = useState<{
        originalLines: number
        uniqueLines: number
        removedLines: number
    }>({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Metin girip Satırları Temizle butonuna tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Duplicate satırları temizle
    const removeDuplicates = useCallback((text: string, caseSens: boolean, trim: boolean, removeEmpty: boolean, sort: SortOrder) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
            setStatus({
                type: "idle",
                msg: "Metin girin"
            })
            return
        }

        try {
            // Satırlara ayır
            let lines = text.split('\n')

            // Orijinal satır sayısı
            const originalLines = lines.length

            // Boş satırları temizle
            if (removeEmpty) {
                lines = lines.filter(line => line.trim() !== '')
            }

            // Satırları trim'le
            if (trim) {
                lines = lines.map(line => line.trim())
            }

            // Benzersiz satırları bul
            const seen = new Set<string>()
            const uniqueLines: string[] = []

            for (const line of lines) {
                const key = caseSens ? line : line.toLowerCase()
                if (!seen.has(key)) {
                    seen.add(key)
                    uniqueLines.push(line)
                }
            }

            // Sıralama
            const sortedLines = [...uniqueLines]
            if (sort === "asc") {
                sortedLines.sort((a, b) => {
                    const compareA = caseSens ? a : a.toLowerCase()
                    const compareB = caseSens ? b : b.toLowerCase()
                    return compareA.localeCompare(compareB)
                })
            } else if (sort === "desc") {
                sortedLines.sort((a, b) => {
                    const compareA = caseSens ? a : a.toLowerCase()
                    const compareB = caseSens ? b : b.toLowerCase()
                    return compareB.localeCompare(compareA)
                })
            }

            const result = sortedLines.join('\n')
            setOutput(result)

            const removedLines = originalLines - sortedLines.length
            setStats({
                originalLines,
                uniqueLines: sortedLines.length,
                removedLines
            })

            setStatus({
                type: "ok",
                msg: removedLines > 0
                    ? `✅ ${removedLines} tekrar eden satır temizlendi`
                    : "✅ Tekrar eden satır bulunamadı",
                meta: `${originalLines} → ${sortedLines.length} satır`
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
            setStatus({
                type: "error",
                msg: `❌ ${error.message}`
            })
        }
    }, [])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => removeDuplicates(val, caseSensitive, trimLines, removeEmptyLines, sortOrder), 400)
    }, [caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // Seçenek değişikliği
    const onOptionChange = useCallback(() => {
        removeDuplicates(input, caseSensitive, trimLines, removeEmptyLines, sortOrder)
    }, [input, caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            removeDuplicates(SAMPLE_TEXT, caseSensitive, trimLines, removeEmptyLines, sortOrder)
        }
    }, [caseSensitive, trimLines, removeEmptyLines, sortOrder, removeDuplicates])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLines: 0, uniqueLines: 0, removedLines: 0 })
        setStatus({
            type: "idle",
            msg: "Metin girip Satırları Temizle butonuna tıklayın"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        removeDuplicates(SAMPLE_TEXT, caseSensitive, trimLines, removeEmptyLines, sortOrder)
    }

    // Toast
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast("Kopyalanacak metin yok")
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast("Kopyalandı ✓"))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            removeDuplicates(text, caseSensitive, trimLines, removeEmptyLines, sortOrder)
        } catch {
            showToast("Pano okunamadı")
        }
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

    // Sıralama seçenekleri
    const sortOptions: { value: SortOrder; label: string }[] = [
        { value: "none", label: "Sıralama Yok" },
        { value: "asc", label: "A-Z" },
        { value: "desc", label: "Z-A" },
    ]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={() => removeDuplicates(input, caseSensitive, trimLines, removeEmptyLines, sortOrder)}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Satırları Temizle
                </button>
                <div className="w-px h-5 bg-white/10" />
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
                    onClick={copyOutput}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Kopyala
                </button>
            </div>

            {/* Options */}
            <div className="flex flex-wrap items-center gap-4 p-3 bg-[#1a1d27] border border-white/8 rounded-lg">
                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={caseSensitive}
                        onChange={(e) => {
                            setCaseSensitive(e.target.checked)
                            setTimeout(onOptionChange, 100)
                        }}
                        className="accent-indigo-500"
                    />
                    Büyük/Küçük Harf Duyarlı
                </label>

                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={trimLines}
                        onChange={(e) => {
                            setTrimLines(e.target.checked)
                            setTimeout(onOptionChange, 100)
                        }}
                        className="accent-indigo-500"
                    />
                    Satırları Trim&apos;le
                </label>

                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={removeEmptyLines}
                        onChange={(e) => {
                            setRemoveEmptyLines(e.target.checked)
                            setTimeout(onOptionChange, 100)
                        }}
                        className="accent-indigo-500"
                    />
                    Boş Satırları Kaldır
                </label>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Sırala:</label>
                    <select
                        value={sortOrder}
                        onChange={(e) => {
                            setSortOrder(e.target.value as SortOrder)
                            setTimeout(onOptionChange, 100)
                        }}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        {sortOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.originalLines > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-[#1a1d27] p-3 rounded-lg border border-white/5">
          <span className="text-white/40">
            Orijinal: <span className="text-white">{stats.originalLines}</span>
          </span>
                    <span className="text-white/40">
            Benzersiz: <span className="text-emerald-400">{stats.uniqueLines}</span>
          </span>
                    <span className="text-white/40">
            Temizlenen: <span className="text-red-400">{stats.removedLines}</span>
          </span>
                    {stats.removedLines > 0 && (
                        <span className="text-yellow-400">
              %{Math.round((stats.removedLines / stats.originalLines) * 100)} azaldı
            </span>
                    )}
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Giriş</span>
                        <div className="flex gap-1">
                            <span className="text-xs text-white/30">{stats.originalLines} satır</span>
                            <button
                                onClick={handlePaste}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Yapıştır
                            </button>
                        </div>
                    </div>
                    <textarea
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder="Metin girin..."
                        spellCheck={false}
                        className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed bg-transparent text-white resize-none outline-none placeholder:text-white/20"
                    />
                </div>

                {/* Output */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Çıktı</span>
                        <div className="flex gap-1">
                            <span className="text-xs text-white/30">{stats.uniqueLines} satır</span>
                            <button
                                onClick={copyOutput}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-white/90 break-all">
              {output || "Temizlenmiş metin burada görünecek..."}
            </span>
                    </div>
                </div>
            </div>

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Bilgi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📍 Çalışma Mantığı</span>
                        <br />Satırları karşılaştırır ve tekrar edenleri kaldırır
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔧 Seçenekler</span>
                        <br />Büyük/küçük harf duyarlılığı, trim, boş satır temizleme, sıralama
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📊 Kullanım Alanları</span>
                        <br />Liste temizleme, veri deduplikasyonu, metin normalizasyonu
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">💡 İpucu</span>
                        <br />Büyük metinlerde performans için debounce kullanılır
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