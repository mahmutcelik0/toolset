"use client"

import { useState, useCallback, useEffect, useRef } from "react"
import { nanoid, customAlphabet } from "nanoid"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

type AlphabetType = "default" | "numbers" | "letters" | "alphanumeric" | "hex" | "custom"

export default function NanoIdGenerator() {
    const [nanoId, setNanoId] = useState<string>("")
    const [count, setCount] = useState<number>(1)
    const [ids, setIds] = useState<string[]>([])
    const [length, setLength] = useState<number>(21)
    const [alphabetType, setAlphabetType] = useState<AlphabetType>("default")
    const [customAlphabetStr, setCustomAlphabetStr] = useState<string>("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Nano ID oluşturmak için butona tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const [isUpperCase, setIsUpperCase] = useState<boolean>(false)
    const [autoGenerate, setAutoGenerate] = useState<boolean>(false)
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Alfabe seçenekleri
    const alphabets: Record<AlphabetType, string> = {
        default: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_-",
        numbers: "0123456789",
        letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
        alphanumeric: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
        hex: "0123456789ABCDEF",
        custom: customAlphabetStr
    }

    // Nano ID oluştur
    const generateNanoId = useCallback((size: number, alphabet: string): string => {
        const customNano = customAlphabet(alphabet, size)
        return customNano()
    }, [])

    // Tek Nano ID oluştur
    const generateSingleId = useCallback((size: number, alphabetType: AlphabetType, upperCase: boolean) => {
        const alphabet = alphabets[alphabetType]
        if (!alphabet || alphabet.length === 0) {
            setStatus({
                type: "error",
                msg: "❌ Geçersiz alfabe"
            })
            return ""
        }

        try {
            let id = generateNanoId(size, alphabet)
            if (upperCase) {
                id = id.toUpperCase()
            }
            setNanoId(id)
            setStatus({
                type: "ok",
                msg: "✅ Nano ID oluşturuldu",
                meta: `${id.length} karakter · ${alphabetType}`
            })
            return id
        } catch (e) {
            const error = e as Error
            setStatus({
                type: "error",
                msg: `❌ ${error.message}`
            })
            return ""
        }
    }, [generateNanoId, alphabets])

    // Çoklu Nano ID oluştur
    const generateMultipleIds = useCallback((size: number, alphabetType: AlphabetType, upperCase: boolean, count: number) => {
        const alphabet = alphabets[alphabetType]
        if (!alphabet || alphabet.length === 0) {
            setStatus({
                type: "error",
                msg: "❌ Geçersiz alfabe"
            })
            return []
        }

        try {
            const ids: string[] = []
            for (let i = 0; i < count; i++) {
                let id = generateNanoId(size, alphabet)
                if (upperCase) {
                    id = id.toUpperCase()
                }
                ids.push(id)
            }
            setIds(ids)
            setStatus({
                type: "ok",
                msg: `✅ ${count} Nano ID oluşturuldu`,
                meta: `${size} karakter · ${alphabetType}`
            })
            return ids
        } catch (e) {
            const error = e as Error
            setStatus({
                type: "error",
                msg: `❌ ${error.message}`
            })
            return []
        }
    }, [generateNanoId, alphabets])

    // Ana oluşturma fonksiyonu
    const generate = useCallback(() => {
        const currentAlphabet = alphabetType === "custom" ? customAlphabetStr : alphabets[alphabetType]
        if (!currentAlphabet || currentAlphabet.length === 0) {
            setStatus({
                type: "error",
                msg: "❌ Geçersiz alfabe"
            })
            return
        }

        if (count === 1) {
            generateSingleId(length, alphabetType, isUpperCase)
        } else {
            generateMultipleIds(length, alphabetType, isUpperCase, count)
        }
    }, [length, alphabetType, isUpperCase, count, customAlphabetStr, alphabets, generateSingleId, generateMultipleIds])

    // İlk yükleme - sadece bir kere çalışsın
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            generate()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // Auto-generate
    useEffect(() => {
        if (autoGenerate) {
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
    }, [autoGenerate, generate])

    // Toast
    const showToast = (msg: string) => {
        setToast(msg)
        setTimeout(() => setToast(""), 2000)
    }

    // Kopyala - Tek
    const copySingle = () => {
        if (!nanoId) {
            showToast("Kopyalanacak ID yok")
            return
        }
        navigator.clipboard.writeText(nanoId).then(() => showToast("Kopyalandı ✓"))
    }

    // Kopyala - Çoklu
    const copyMultiple = (id: string, index: number) => {
        navigator.clipboard.writeText(id).then(() => {
            setCopiedIndex(index)
            showToast(`#${index + 1} kopyalandı ✓`)
            setTimeout(() => setCopiedIndex(null), 1500)
        })
    }

    // Hepsini kopyala
    const copyAll = () => {
        if (ids.length === 0) {
            showToast("Kopyalanacak ID yok")
            return
        }
        const text = ids.join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(`${ids.length} ID kopyalandı ✓`))
    }

    // ID'leri indir
    const downloadIds = () => {
        if (ids.length === 0 && !nanoId) {
            showToast("İndirilecek ID yok")
            return
        }
        const text = ids.length > 0 ? ids.join('\n') : nanoId
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        a.download = `nanoids_${Date.now()}.txt`
        a.click()
        showToast("İndiriliyor…")
    }

    // Temizle
    const doClear = () => {
        setNanoId("")
        setIds([])
        setStatus({
            type: "idle",
            msg: "Nano ID oluşturmak için butona tıklayın"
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

    // Alfabe değişikliği
    const onAlphabetChange = (type: AlphabetType) => {
        setAlphabetType(type)
        if (type !== "custom") {
            setTimeout(() => generate(), 100)
        }
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={generate}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    {count === 1 ? "Oluştur" : `${count} Adet Oluştur`}
                </button>
                <div className="w-px h-5 bg-white/10" />
                <button
                    onClick={doClear}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    Temizle
                </button>
                <button
                    onClick={downloadIds}
                    className="h-8 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-sm text-white rounded-lg transition-colors"
                >
                    İndir
                </button>
            </div>

            {/* Options */}
            <div className="flex flex-wrap items-center gap-4 p-3 bg-[#1a1d27] border border-white/8 rounded-lg">
                <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Adet:</label>
                    <select
                        value={count}
                        onChange={(e) => setCount(parseInt(e.target.value))}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        {[1, 5, 10, 25, 50, 100].map((num) => (
                            <option key={num} value={num}>{num}</option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Uzunluk:</label>
                    <select
                        value={length}
                        onChange={(e) => setLength(parseInt(e.target.value))}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        {[6, 8, 10, 12, 16, 21, 32, 64].map((num) => (
                            <option key={num} value={num}>{num}</option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-white/40">Alfabe:</label>
                    <select
                        value={alphabetType}
                        onChange={(e) => onAlphabetChange(e.target.value as AlphabetType)}
                        className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400"
                    >
                        <option value="default">Varsayılan</option>
                        <option value="alphanumeric">Alfanümerik</option>
                        <option value="letters">Harf</option>
                        <option value="numbers">Sayı</option>
                        <option value="hex">Hex</option>
                        <option value="custom">Özel</option>
                    </select>
                </div>

                {alphabetType === "custom" && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-white/40">Karakterler:</label>
                        <input
                            type="text"
                            value={customAlphabetStr}
                            onChange={(e) => setCustomAlphabetStr(e.target.value)}
                            className="h-8 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white outline-none focus:border-indigo-400 w-48"
                            placeholder="ABCDEFGH..."
                        />
                    </div>
                )}

                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={isUpperCase}
                        onChange={(e) => {
                            setIsUpperCase(e.target.checked)
                            if (nanoId) {
                                setNanoId(e.target.checked ? nanoId.toUpperCase() : nanoId.toLowerCase())
                            }
                            if (ids.length > 0) {
                                setIds(ids.map(id => e.target.checked ? id.toUpperCase() : id.toLowerCase()))
                            }
                        }}
                        className="accent-indigo-500"
                    />
                    Büyük Harf
                </label>

                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={autoGenerate}
                        onChange={(e) => setAutoGenerate(e.target.checked)}
                        className="accent-indigo-500"
                    />
                    Auto-Generate
                </label>

                <span className="text-xs text-white/30 ml-auto">
          Nano ID · {length} karakter
        </span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Single ID */}
            {count === 1 && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Nano ID</span>
                        <div className="flex gap-1">
                            <button
                                onClick={copySingle}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="p-4 font-mono text-sm">
            <span className="text-yellow-300 break-all">
              {nanoId || "Nano ID oluşturmak için butona tıklayın..."}
            </span>
                    </div>
                </div>
            )}

            {/* Multiple IDs */}
            {count > 1 && ids.length > 0 && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">
              {ids.length} Nano ID
            </span>
                        <div className="flex gap-1">
                            <button
                                onClick={copyAll}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Hepsini Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="p-4 max-h-64 overflow-auto space-y-1">
                        {ids.map((id, index) => (
                            <div
                                key={index}
                                className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                                    copiedIndex === index ? 'bg-emerald-500/20' : 'hover:bg-white/5'
                                }`}
                            >
                <span className="font-mono text-sm text-white/80 break-all">
                  #{index + 1} {id}
                </span>
                                <button
                                    onClick={() => copyMultiple(id, index)}
                                    className="ml-2 text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors shrink-0"
                                >
                                    {copiedIndex === index ? '✅' : '📋'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Nano ID Nedir?</span>
                    </div>
                    <div className="p-4 text-xs text-white/40 space-y-1">
                        <div>📌 Nano ID = Küçük, güvenli, URL dostu ID</div>
                        <div>🔢 Varsayılan: 21 karakter (126-bit)</div>
                        <div>📋 Alfabe: A-Z, a-z, 0-9, _, -</div>
                        <div>🎲 Kriptografik olarak güvenli</div>
                        <div>⚡ UUID'den daha hızlı</div>
                    </div>
                </div>

                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Nano ID vs UUID</span>
                    </div>
                    <div className="p-4 text-xs text-white/40 space-y-1">
                        <div>🔹 Nano ID: 21 karakter (126-bit)</div>
                        <div>🔹 UUID v4: 36 karakter (128-bit)</div>
                        <div>🔹 Nano ID %40 daha kısa</div>
                        <div>🔹 Nano ID URL dostu (_ ve -)</div>
                        <div>🔹 Nano ID daha hızlı</div>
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