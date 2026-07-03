"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = `Merhaba Dünya!
Bu bir reverse text test metnidir.
1234567890
!@#$%^&*()
Merhaba`

type ReverseMode = "full" | "words" | "lines" | "characters"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function ReverseText() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [mode, setMode] = useState<ReverseMode>("full")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Metin girip Ters Çevir butonuna tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const [stats, setStats] = useState<{
        originalLength: number
        reversedLength: number
    }>({ originalLength: 0, reversedLength: 0 })
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Metni ters çevir
    const reverseText = useCallback((text: string, reverseMode: ReverseMode) => {
        if (!text.trim()) {
            setOutput("")
            setStats({ originalLength: 0, reversedLength: 0 })
            setStatus({
                type: "idle",
                msg: "Metin girin"
            })
            return
        }

        try {
            let result = ""
            const originalLength = text.length

            switch (reverseMode) {
                case "full":
                    // Tüm metni ters çevir
                    result = text.split('').reverse().join('')
                    break

                case "words":
                    // Kelimeleri ters çevir (kelime sırasını değil, her kelimeyi ters çevir)
                    result = text.split(/\b/).map(word => {
                        // Boşluk ve noktalama işaretlerini koru
                        if (word.trim() === '' || /^[^a-zA-ZğüşıöçĞÜŞİÖÇ]$/.test(word)) {
                            return word
                        }
                        return word.split('').reverse().join('')
                    }).join('')
                    break

                case "lines":
                    // Satır sırasını ters çevir
                    result = text.split('\n').reverse().join('\n')
                    break

                case "characters":
                    // Karakterleri ters çevir (emoji'leri koruyarak)
                    const chars = [...text]
                    result = chars.reverse().join('')
                    break

                default:
                    result = text.split('').reverse().join('')
            }

            setOutput(result)
            setStats({
                originalLength,
                reversedLength: result.length
            })

            const modeLabels: Record<ReverseMode, string> = {
                full: "Tam metin",
                words: "Kelimeler",
                lines: "Satırlar",
                characters: "Karakterler"
            }

            setStatus({
                type: "ok",
                msg: `✅ ${modeLabels[reverseMode]} ters çevrildi`,
                meta: `${originalLength} → ${result.length} karakter`
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStats({ originalLength: 0, reversedLength: 0 })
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
        debounce.current = setTimeout(() => reverseText(val, mode), 300)
    }, [mode, reverseText])

    // Mode değişikliği
    const onModeChange = useCallback((newMode: ReverseMode) => {
        setMode(newMode)
        reverseText(input, newMode)
    }, [input, reverseText])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            reverseText(SAMPLE_TEXT, mode)
        }
    }, [mode, reverseText])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStats({ originalLength: 0, reversedLength: 0 })
        setStatus({
            type: "idle",
            msg: "Metin girip Ters Çevir butonuna tıklayın"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        reverseText(SAMPLE_TEXT, mode)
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
            reverseText(text, mode)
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
    const modeOptions: { value: ReverseMode; label: string; description: string; icon: string }[] = [
        { value: "full", label: "Tam Metin", description: "Tüm metni ters çevir", icon: "🔄" },
        { value: "words", label: "Kelimeler", description: "Her kelimeyi ters çevir", icon: "📝" },
        { value: "lines", label: "Satırlar", description: "Satır sırasını ters çevir", icon: "📄" },
        { value: "characters", label: "Karakterler", description: "Karakterleri ters çevir (emoji korumalı)", icon: "🔤" },
    ]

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
                        title={opt.description}
                    >
                        <span className="mr-1">{opt.icon}</span>
                        {opt.label}
                    </button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={() => reverseText(input, mode)}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Ters Çevir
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

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Stats */}
            {stats.originalLength > 0 && (
                <div className="flex flex-wrap gap-4 text-xs font-mono bg-[#1a1d27] p-3 rounded-lg border border-white/5">
          <span className="text-white/40">
            Orijinal: <span className="text-white">{stats.originalLength}</span>
          </span>
                    <span className="text-white/40">
            Ters: <span className="text-white">{stats.reversedLength}</span>
          </span>
                    {stats.originalLength === stats.reversedLength && (
                        <span className="text-emerald-400">✅ Boyut aynı</span>
                    )}
                    {stats.originalLength !== stats.reversedLength && (
                        <span className="text-yellow-400">
              Fark: {Math.abs(stats.originalLength - stats.reversedLength)}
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
                            <span className="text-xs text-white/30">{stats.originalLength} karakter</span>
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
                            <span className="text-xs text-white/30">{stats.reversedLength} karakter</span>
                            <button
                                onClick={copyOutput}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 min-h-64 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-white/90 break-all whitespace-pre-wrap">
              {output || "Ters çevrilmiş metin burada görünecek..."}
            </span>
                    </div>
                </div>
            </div>

            {/* Mode Info */}
            <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                    <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Ters Çevirme Metotları</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔄 Tam Metin</span>
                        <br />Tüm metni baştan sona ters çevirir
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📝 Kelimeler</span>
                        <br />Her kelimeyi ayrı ayrı ters çevirir
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">📄 Satırlar</span>
                        <br />Satır sırasını ters çevirir
                    </div>
                    <div className="text-white/40">
                        <span className="text-white/60 font-medium">🔤 Karakterler</span>
                        <br />Karakterleri ters çevirir (emoji korumalı)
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