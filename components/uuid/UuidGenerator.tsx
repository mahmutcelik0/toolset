"use client"

import { useState, useCallback, useEffect, useRef } from "react"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function UuidGenerator() {
    const [uuid, setUuid] = useState<string>("")
    const [count, setCount] = useState<number>(1)
    const [uuids, setUuids] = useState<string[]>([])
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "UUID oluşturmak için butona tıklayın"
    })
    const [toast, setToast] = useState<string>("")
    const [isUpperCase, setIsUpperCase] = useState<boolean>(false)
    const [autoGenerate, setAutoGenerate] = useState<boolean>(false)
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

    // UUID v4 oluştur
    const generateUUID = useCallback((): string => {
        // UUID v4 formatı: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
        // 4 = version, y = 8, 9, a, veya b
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = Math.random() * 16 | 0
            const v = c === 'x' ? r : (r & 0x3 | 0x8)
            return v.toString(16)
        })
    }, [])

    // UUID oluştur (büyük/küçük harf seçeneği ile)
    const generateUuidWithCase = useCallback((upperCase: boolean): string => {
        const id = generateUUID()
        return upperCase ? id.toUpperCase() : id.toLowerCase()
    }, [generateUUID])

    // Tek UUID oluştur
    const generateSingleUuid = useCallback((upperCase: boolean) => {
        const id = generateUuidWithCase(upperCase)
        setUuid(id)
        setStatus({
            type: "ok",
            msg: "✅ UUID oluşturuldu",
            meta: `v4 · ${id.length} karakter`
        })
        return id
    }, [generateUuidWithCase])

    // Çoklu UUID oluştur
    const generateMultipleUuids = useCallback((upperCase: boolean, count: number) => {
        const ids: string[] = []
        for (let i = 0; i < count; i++) {
            ids.push(generateUuidWithCase(upperCase))
        }
        setUuids(ids)
        setStatus({
            type: "ok",
            msg: `✅ ${count} UUID oluşturuldu`,
            meta: `v4 · ${ids.length} adet`
        })
        return ids
    }, [generateUuidWithCase])

    // Ana oluşturma fonksiyonu
    const generate = useCallback(() => {
        if (count === 1) {
            generateSingleUuid(isUpperCase)
        } else {
            generateMultipleUuids(isUpperCase, count)
        }
    }, [count, isUpperCase, generateSingleUuid, generateMultipleUuids])

    // İlk yükleme
    useEffect(() => {
        generate()
    }, [generate])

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
        if (!uuid) {
            showToast("Kopyalanacak UUID yok")
            return
        }
        navigator.clipboard.writeText(uuid).then(() => showToast("Kopyalandı ✓"))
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
        if (uuids.length === 0) {
            showToast("Kopyalanacak UUID yok")
            return
        }
        const text = uuids.join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(`${uuids.length} UUID kopyalandı ✓`))
    }

    // UUID'leri indir
    const downloadUuids = () => {
        if (uuids.length === 0 && !uuid) {
            showToast("İndirilecek UUID yok")
            return
        }
        const text = uuids.length > 0 ? uuids.join('\n') : uuid
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        a.download = `uuids_${Date.now()}.txt`
        a.click()
        showToast("İndiriliyor…")
    }

    // Temizle
    const doClear = () => {
        setUuid("")
        setUuids([])
        setStatus({
            type: "idle",
            msg: "UUID oluşturmak için butona tıklayın"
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

    // UUID v4 format kontrolü
    const isValidUuid = (id: string): boolean => {
        const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        return regex.test(id)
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
                    onClick={downloadUuids}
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

                <label className="flex items-center gap-2 text-xs text-white/60 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={isUpperCase}
                        onChange={(e) => {
                            setIsUpperCase(e.target.checked)
                            // Mevcut UUID'leri güncelle
                            if (uuid) {
                                setUuid(e.target.checked ? uuid.toUpperCase() : uuid.toLowerCase())
                            }
                            if (uuids.length > 0) {
                                setUuids(uuids.map(id => e.target.checked ? id.toUpperCase() : id.toLowerCase()))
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
          UUID v4 · {count === 1 ? '32' : `${count} x 32`} karakter
        </span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Single UUID */}
            {count === 1 && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">UUID</span>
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
              {uuid || "UUID oluşturmak için butona tıklayın..."}
            </span>
                        {uuid && isValidUuid(uuid) && (
                            <span className="ml-2 text-xs text-emerald-400">✅ v4</span>
                        )}
                    </div>
                </div>
            )}

            {/* Multiple UUIDs */}
            {count > 1 && uuids.length > 0 && (
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8">
            <span className="text-xs font-medium tracking-widest text-white/30 uppercase">
              {uuids.length} UUID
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
                        {uuids.map((id, index) => (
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

            {/* UUID Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">UUID v4 Nedir?</span>
                    </div>
                    <div className="p-4 text-xs text-white/40 space-y-1">
                        <div>📌 UUID = Universally Unique Identifier</div>
                        <div>🔢 128-bit (32 hex karakter)</div>
                        <div>📋 Format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx</div>
                        <div>🎲 Rastgele (kriptografik olmayan)</div>
                        <div>🔄 Çakışma ihtimali çok düşük</div>
                    </div>
                </div>

                <div className="bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="px-3 py-2 bg-[#22263a] border-b border-white/8">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Kullanım Alanları</span>
                    </div>
                    <div className="p-4 text-xs text-white/40 space-y-1">
                        <div>🗄️ Veritabanı primary key</div>
                        <div>🌐 API request ID</div>
                        <div>📦 Session/Token ID</div>
                        <div>📨 Message ID</div>
                        <div>🖥️ Dosya/Resource ID</div>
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