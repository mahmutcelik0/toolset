"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT1 = `Merhaba Dünya!
Bu bir test metnidir.
React ile geliştirilmiştir.
Satır ekleme testi.
Bu satır değişecek.
Son satır.`

const SAMPLE_TEXT2 = `Merhaba Dünya!
Bu bir test metnidir.
Next.js ile geliştirilmiştir.
Satır ekleme testi.
Bu satır değişti.
Yeni eklenen satır.
Son satır.`

type DiffMode = "lines" | "words" | "characters"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface DiffResult {
    type: "added" | "removed" | "unchanged"
    content: string
    lineNumber?: number
}

export default function TextDiff() {
    const [text1, setText1] = useState<string>(SAMPLE_TEXT1)
    const [text2, setText2] = useState<string>(SAMPLE_TEXT2)
    const [diffResult, setDiffResult] = useState<DiffResult[]>([])
    const [mode, setMode] = useState<DiffMode>("lines")
    const [stats, setStats] = useState<{
        added: number
        removed: number
        unchanged: number
    }>({ added: 0, removed: 0, unchanged: 0 })
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "İki metni karşılaştırmak için Karşılaştır butonuna tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const [sideBySide, setSideBySide] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Satır bazında diff
    const diffLines = (a: string, b: string): DiffResult[] => {
        const lines1 = a.split('\n')
        const lines2 = b.split('\n')
        const result: DiffResult[] = []

        // LCS algoritması ile en uzun ortak alt diziyi bul
        const lcs = (arr1: string[], arr2: string[]): string[] => {
            const dp: number[][] = Array(arr1.length + 1).fill(null).map(() => Array(arr2.length + 1).fill(0))

            for (let i = 1; i <= arr1.length; i++) {
                for (let j = 1; j <= arr2.length; j++) {
                    if (arr1[i-1] === arr2[j-1]) {
                        dp[i][j] = dp[i-1][j-1] + 1
                    } else {
                        dp[i][j] = Math.max(dp[i-1][j], dp[i][j-1])
                    }
                }
            }

            // LCS'yi geri izle
            const lcsResult: string[] = []
            let i = arr1.length, j = arr2.length
            while (i > 0 && j > 0) {
                if (arr1[i-1] === arr2[j-1]) {
                    lcsResult.unshift(arr1[i-1])
                    i--
                    j--
                } else if (dp[i-1][j] > dp[i][j-1]) {
                    i--
                } else {
                    j--
                }
            }
            return lcsResult
        }

        const lcsLines = lcs(lines1, lines2)
        const lcsSet = new Set(lcsLines)

        // Satırları karşılaştır
        const maxLen = Math.max(lines1.length, lines2.length)
        for (let i = 0; i < maxLen; i++) {
            const line1 = i < lines1.length ? lines1[i] : null
            const line2 = i < lines2.length ? lines2[i] : null

            if (line1 === null) {
                result.push({ type: "added", content: line2!, lineNumber: i + 1 })
            } else if (line2 === null) {
                result.push({ type: "removed", content: line1, lineNumber: i + 1 })
            } else if (line1 === line2) {
                result.push({ type: "unchanged", content: line1, lineNumber: i + 1 })
            } else {
                // Satır farklı, detaylı karşılaştırma
                result.push({ type: "removed", content: line1, lineNumber: i + 1 })
                result.push({ type: "added", content: line2, lineNumber: i + 1 })
            }
        }

        return result
    }

    // Kelime bazında diff
    const diffWords = (a: string, b: string): DiffResult[] => {
        const words1 = a.split(/\s+/)
        const words2 = b.split(/\s+/)
        const result: DiffResult[] = []

        const maxLen = Math.max(words1.length, words2.length)
        for (let i = 0; i < maxLen; i++) {
            const word1 = i < words1.length ? words1[i] : null
            const word2 = i < words2.length ? words2[i] : null

            if (word1 === null) {
                result.push({ type: "added", content: word2! })
            } else if (word2 === null) {
                result.push({ type: "removed", content: word1 })
            } else if (word1 === word2) {
                result.push({ type: "unchanged", content: word1 })
            } else {
                result.push({ type: "removed", content: word1 })
                result.push({ type: "added", content: word2 })
            }
        }

        return result
    }

    // Karakter bazında diff
    const diffCharacters = (a: string, b: string): DiffResult[] => {
        const chars1 = [...a]
        const chars2 = [...b]
        const result: DiffResult[] = []

        const maxLen = Math.max(chars1.length, chars2.length)
        for (let i = 0; i < maxLen; i++) {
            const char1 = i < chars1.length ? chars1[i] : null
            const char2 = i < chars2.length ? chars2[i] : null

            if (char1 === null) {
                result.push({ type: "added", content: char2! })
            } else if (char2 === null) {
                result.push({ type: "removed", content: char1 })
            } else if (char1 === char2) {
                result.push({ type: "unchanged", content: char1 })
            } else {
                result.push({ type: "removed", content: char1 })
                result.push({ type: "added", content: char2 })
            }
        }

        return result
    }

    // Ana diff fonksiyonu
    const computeDiff = useCallback((a: string, b: string, diffMode: DiffMode) => {
        if (!a.trim() || !b.trim()) {
            setDiffResult([])
            setStats({ added: 0, removed: 0, unchanged: 0 })
            setStatus({
                type: "idle",
                msg: !a.trim() && !b.trim() ? "Her iki metni de girin" : !a.trim() ? "1. metni girin" : "2. metni girin"
            })
            return
        }

        try {
            let result: DiffResult[] = []

            switch (diffMode) {
                case "lines":
                    result = diffLines(a, b)
                    break
                case "words":
                    result = diffWords(a, b)
                    break
                case "characters":
                    result = diffCharacters(a, b)
                    break
                default:
                    result = diffLines(a, b)
            }

            setDiffResult(result)

            const added = result.filter(r => r.type === "added").length
            const removed = result.filter(r => r.type === "removed").length
            const unchanged = result.filter(r => r.type === "unchanged").length

            setStats({ added, removed, unchanged })

            const modeLabels: Record<DiffMode, string> = {
                lines: "Satır",
                words: "Kelime",
                characters: "Karakter"
            }

            setStatus({
                type: "ok",
                msg: `✅ ${modeLabels[diffMode]} bazında karşılaştırma tamamlandı`,
                meta: `+${added} eklendi, -${removed} çıkarıldı, ${unchanged} aynı`
            })
        } catch (e) {
            const error = e as Error
            setDiffResult([])
            setStats({ added: 0, removed: 0, unchanged: 0 })
            setStatus({
                type: "error",
                msg: `❌ ${error.message}`
            })
        }
    }, [])

    // Metin değişikliği
    const onText1Change = useCallback((val: string) => {
        setText1(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(val, text2, mode), 300)
    }, [text2, mode, computeDiff])

    const onText2Change = useCallback((val: string) => {
        setText2(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => computeDiff(text1, val, mode), 300)
    }, [text1, mode, computeDiff])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: DiffMode) => {
        setMode(newMode)
        computeDiff(text1, text2, newMode)
    }, [text1, text2, computeDiff])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            computeDiff(SAMPLE_TEXT1, SAMPLE_TEXT2, mode)
        }
    }, [mode, computeDiff])

    // Temizle
    const doClear = () => {
        setText1("")
        setText2("")
        setDiffResult([])
        setStats({ added: 0, removed: 0, unchanged: 0 })
        setStatus({
            type: "idle",
            msg: "İki metni karşılaştırmak için Karşılaştır butonuna tıklayın"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setText1(SAMPLE_TEXT1)
        setText2(SAMPLE_TEXT2)
        computeDiff(SAMPLE_TEXT1, SAMPLE_TEXT2, mode)
    }

    // Yer değiştir
    const doSwap = () => {
        const temp = text1
        setText1(text2)
        setText2(temp)
        computeDiff(text2, temp, mode)
    }

    // Toast
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala
    const copyResult = () => {
        if (diffResult.length === 0) {
            showToast("Kopyalanacak sonuç yok")
            return
        }
        const text = diffResult.map(r => `${r.type}: ${r.content}`).join('\n')
        navigator.clipboard.writeText(text).then(() => showToast("Kopyalandı ✓"))
    }

    // Yapıştır
    const handlePaste1 = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setText1(text)
            computeDiff(text, text2, mode)
        } catch {
            showToast("Pano okunamadı")
        }
    }

    const handlePaste2 = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setText2(text)
            computeDiff(text1, text, mode)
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

    // Mode seçenekleri
    const modeOptions: { value: DiffMode; label: string; icon: string }[] = [
        { value: "lines", label: "Satır", icon: "📄" },
        { value: "words", label: "Kelime", icon: "📝" },
        { value: "characters", label: "Karakter", icon: "🔤" },
    ]

    // Diff sonucunu render et
    const renderDiffResult = () => {
        if (diffResult.length === 0) {
            return <div className="text-white/40 text-center py-8">Karşılaştırma sonucu burada görünecek</div>
        }

        return (
            <div className="space-y-0.5 font-mono text-sm">
                {diffResult.map((item, index) => {
                    let bgColor = ""
                    let textColor = ""
                    let prefix = ""

                    if (item.type === "added") {
                        bgColor = "bg-emerald-500/20"
                        textColor = "text-emerald-300"
                        prefix = "+ "
                    } else if (item.type === "removed") {
                        bgColor = "bg-red-500/20"
                        textColor = "text-red-300"
                        prefix = "- "
                    } else {
                        bgColor = "bg-white/5"
                        textColor = "text-white/50"
                        prefix = "  "
                    }

                    return (
                        <div key={index} className={`${bgColor} px-3 py-1 rounded ${textColor}`}>
                            <span className="opacity-50 select-none">{prefix}</span>
                            {item.content || " "}
                        </div>
                    )
                })}
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {/* Mode buttons */}
            <div className="flex flex-wrap gap-1.5">
                {modeOptions.map((opt) => (
                    <button
                        key={opt.value}
                        onClick={() => onModeChange(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            mode === opt.value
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
                    onClick={() => computeDiff(text1, text2, mode)}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Karşılaştır
                </button>
                <button
                    onClick={doSwap}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    ↔ Yer Değiştir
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
                    onClick={copyResult}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Sonucu Kopyala
                </button>
                <button
                    onClick={() => setSideBySide(!sideBySide)}
                    className={`h-8 px-4 border text-sm rounded-lg transition-colors ${
                        sideBySide
                            ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-300"
                            : "bg-white/5 hover:bg-white/10 border-white/10 text-white/60"
                    }`}
                >
                    {sideBySide ? "📋 Normal" : "📊 Yan Yana"}
                </button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.added > 0 || stats.removed > 0 || stats.unchanged > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-[#1a1d27] p-3 rounded-lg border border-white/5">
                    <span className="text-emerald-400">+{stats.added} eklendi</span>
                    <span className="text-red-400">-{stats.removed} çıkarıldı</span>
                    <span className="text-white/40">{stats.unchanged} aynı</span>
                    <span className="text-white/40">Toplam: {stats.added + stats.removed + stats.unchanged} fark</span>
                </div>
            )}

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Text 1 */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Metin 1</span>
                        <button
                            onClick={handlePaste1}
                            className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                        >
                            Yapıştır
                        </button>
                    </div>
                    <textarea
                        value={text1}
                        onChange={(e) => onText1Change(e.target.value)}
                        placeholder="1. metni girin..."
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed bg-transparent text-white resize-none outline-none placeholder:text-white/20"
                    />
                </div>

                {/* Text 2 */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Metin 2</span>
                        <button
                            onClick={handlePaste2}
                            className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                        >
                            Yapıştır
                        </button>
                    </div>
                    <textarea
                        value={text2}
                        onChange={(e) => onText2Change(e.target.value)}
                        placeholder="2. metni girin..."
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed bg-transparent text-white resize-none outline-none placeholder:text-white/20"
                    />
                </div>
            </div>

            {/* Diff Result */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Farklar</span>
                    <span className="text-xs text-white/30">
            {diffResult.length} {mode === "lines" ? "satır" : mode === "words" ? "kelime" : "karakter"}
          </span>
                </div>
                <div className="p-4 max-h-80 overflow-auto">
                    {renderDiffResult()}
                </div>
            </div>

            {/* Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Diff Bilgisi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📄 Satır</span>
                        <br />Satır bazında karşılaştırma
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📝 Kelime</span>
                        <br />Kelime bazında karşılaştırma
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔤 Karakter</span>
                        <br />Karakter bazında karşılaştırma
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