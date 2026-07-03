"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = `elma
armut
çilek
muz
portakal
kivi
üzüm
ananas
şeftali
karpuz
elma
armut`

type SortDirection = "asc" | "desc"
type SortMethod = "alphabetical" | "length" | "numeric" | "random"
type DuplicateAction = "keep" | "remove"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function SortLines() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [direction, setDirection] = useState<SortDirection>("asc")
    const [method, setMethod] = useState<SortMethod>("alphabetical")
    const [duplicateAction, setDuplicateAction] = useState<DuplicateAction>("keep")
    const [caseSensitive, setCaseSensitive] = useState<boolean>(false)
    const [trimLines, setTrimLines] = useState<boolean>(true)
    const [removeEmptyLines, setRemoveEmptyLines] = useState<boolean>(true)
    const [stats, setStats] = useState<{
        originalLines: number
        sortedLines: number
        uniqueLines: number
    }>({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Metin girip Satırları Sırala butonuna tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Satırları sırala
    const sortLines = useCallback((text: string, dir: SortDirection, mtd: SortMethod, dupAction: DuplicateAction, caseSens: boolean, trim: boolean, removeEmpty: boolean) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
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

            // Sıralama fonksiyonu
            let sortedLines: string[]

            switch (mtd) {
                case "alphabetical":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const compareA = caseSens ? a : a.toLowerCase()
                        const compareB = caseSens ? b : b.toLowerCase()
                        return dir === "asc"
                            ? compareA.localeCompare(compareB)
                            : compareB.localeCompare(compareA)
                    })
                    break

                case "length":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const lenA = a.length
                        const lenB = b.length
                        return dir === "asc" ? lenA - lenB : lenB - lenA
                    })
                    break

                case "numeric":
                    sortedLines = [...lines]
                    sortedLines.sort((a, b) => {
                        const numA = parseFloat(a.trim())
                        const numB = parseFloat(b.trim())
                        if (isNaN(numA) && isNaN(numB)) return 0
                        if (isNaN(numA)) return dir === "asc" ? 1 : -1
                        if (isNaN(numB)) return dir === "asc" ? -1 : 1
                        return dir === "asc" ? numA - numB : numB - numA
                    })
                    break

                case "random":
                    sortedLines = [...lines]
                    for (let i = sortedLines.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1))
                        ;[sortedLines[i], sortedLines[j]] = [sortedLines[j], sortedLines[i]]
                    }
                    break

                default:
                    sortedLines = [...lines]
            }

            // Duplicate'leri kaldır
            let uniqueLines: string[] = []
            if (dupAction === "remove") {
                const seen = new Set<string>()
                for (const line of sortedLines) {
                    const key = caseSens ? line : line.toLowerCase()
                    if (!seen.has(key)) {
                        seen.add(key)
                        uniqueLines.push(line)
                    }
                }
            } else {
                uniqueLines = sortedLines
            }

            const result = uniqueLines.join('\n')
            setOutput(result)

            setStats({
                originalLines,
                sortedLines: sortedLines.length,
                uniqueLines: uniqueLines.length
            })

            const removedCount = sortedLines.length - uniqueLines.length
            setStatus({
                type: "ok",
                msg: removedCount > 0
                    ? `✅ ${removedCount} tekrar eden satır temizlendi`
                    : "✅ Satırlar sıralandı",
                meta: `${originalLines} → ${uniqueLines.length} satır`
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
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
        debounce.current = setTimeout(() => sortLines(val, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines), 400)
    }, [direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // Seçenek değişikliği
    const onOptionChange = useCallback(() => {
        sortLines(input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
    }, [input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            sortLines(SAMPLE_TEXT, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
        }
    }, [direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines, sortLines])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLines: 0, sortedLines: 0, uniqueLines: 0 })
        setStatus({
            type: "idle",
            msg: "Metin girip Satırları Sırala butonuna tıklayın"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        sortLines(SAMPLE_TEXT, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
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
            sortLines(text, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)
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

    // Yöntem seçenekleri
    const methodOptions: { value: SortMethod; label: string; icon: string }[] = [
        { value: "alphabetical", label: "Alfabetik", icon: "🔤" },
        { value: "length", label: "Uzunluk", icon: "📏" },
        { value: "numeric", label: "Sayısal", icon: "🔢" },
        { value: "random", label: "Rastgele", icon: "🎲" },
    ]

    // Sıralama seçenekleri
    const directionOptions: { value: SortDirection; label: string; icon: string }[] = [
        { value: "asc", label: "A-Z", icon: "⬆️" },
        { value: "desc", label: "Z-A", icon: "⬇️" },
    ]

    return (
        <div className="space-y-4">
            {/* Method Buttons */}
            <div className="flex flex-wrap gap-1.5">
                {methodOptions.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => {
                            setMethod(opt.value)
                            setTimeout(onOptionChange, 100)
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            method === opt.value
                                ? "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300"
                                : "bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/60"
                        }`}
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Direction Buttons */}
            <div className="flex flex-wrap gap-1.5">
                {directionOptions.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => {
                            setDirection(opt.value)
                            setTimeout(onOptionChange, 100)
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            direction === opt.value
                                ? "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300"
                                : "bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/60"
                        }`}
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={() => sortLines(input, direction, method, duplicateAction, caseSensitive, trimLines, removeEmptyLines)}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Satırları Sırala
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
                    <label className="text-xs text-white/40">Tekrarlar:</label>
                    <select
                        value={duplicateAction}
                        onChange={(e) => {
                            setDuplicateAction(e.target.value as DuplicateAction)
                            setTimeout(onOptionChange, 100)
                        }}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        <option value="keep">Koru</option>
                        <option value="remove">Kaldır</option>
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
            Sıralanmış: <span className="text-white">{stats.sortedLines}</span>
          </span>
                    <span className="text-white/40">
            Benzersiz: <span className="text-emerald-400">{stats.uniqueLines}</span>
          </span>
                    {stats.sortedLines > 0 && stats.uniqueLines < stats.sortedLines && (
                        <span className="text-yellow-400">
              {stats.sortedLines - stats.uniqueLines} tekrar kaldırıldı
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
              {output || "Sıralanmış metin burada görünecek..."}
            </span>
                    </div>
                </div>
            </div>

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Sıralama Metotları</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔤 Alfabetik</span>
                        <br />Metin tabanlı sıralama (A-Z / Z-A)
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📏 Uzunluk</span>
                        <br />Satır uzunluğuna göre sıralama
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔢 Sayısal</span>
                        <br />Sayısal değerlere göre sıralama
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🎲 Rastgele</span>
                        <br />Satırları karıştırır (shuffle)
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