"use client"

import { useState, useCallback, useRef, useEffect } from "react"

const SAMPLE_TEXT = "merhaba dünya! bu bir case converter test metnidir."

type CaseType =
    | "lowercase"
    | "uppercase"
    | "capitalize"
    | "titlecase"
    | "sentencecase"
    | "alternating"
    | "inverse"
    | "camelcase"
    | "pascalcase"
    | "snakecase"
    | "kebabcase"
    | "constantcase"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface CaseOption {
    id: CaseType
    label: string
    description: string
    icon: string
    convert: (text: string) => string
}

export default function CaseConverter() {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [selectedCase, setSelectedCase] = useState<CaseType>("lowercase")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "Metin girip dönüşüm tipini seçin"
    })
    const [toast, setToast] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Case dönüşüm fonksiyonları
    const caseConverters: Record<CaseType, (text: string) => string> = {
        lowercase: (text: string) => text.toLowerCase(),

        uppercase: (text: string) => text.toUpperCase(),

        capitalize: (text: string) => {
            return text.replace(/\b\w/g, (char) => char.toUpperCase())
        },

        titlecase: (text: string) => {
            const exceptions = ['ve', 'ile', 'ya', 'da', 'de', 'mi', 'mu', 'ki', 'için', 'gibi', 'kadar', 'ancak', 'çünkü', 'veya']
            return text.toLowerCase().split(' ').map((word, index) => {
                if (index === 0 || !exceptions.includes(word)) {
                    return word.charAt(0).toUpperCase() + word.slice(1)
                }
                return word
            }).join(' ')
        },

        sentencecase: (text: string) => {
            return text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (char) => char.toUpperCase())
        },

        alternating: (text: string) => {
            return text.split('').map((char, index) => {
                return index % 2 === 0 ? char.toLowerCase() : char.toUpperCase()
            }).join('')
        },

        inverse: (text: string) => {
            return text.split('').map((char) => {
                if (char === char.toUpperCase()) {
                    return char.toLowerCase()
                }
                return char.toUpperCase()
            }).join('')
        },

        camelcase: (text: string) => {
            return text.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase())
        },

        pascalcase: (text: string) => {
            return text.replace(/(^\w|[^a-zA-Z0-9]+\w)/g, (match) => match.replace(/[^a-zA-Z0-9]+/g, '').toUpperCase())
        },

        snakecase: (text: string) => {
            return text.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')
        },

        kebabcase: (text: string) => {
            return text.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')
        },

        constantcase: (text: string) => {
            return text.toUpperCase().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')
        }
    }

    // Case option listesi
    const caseOptions: CaseOption[] = [
        { id: "lowercase", label: "Lowercase", description: "tüm harfler küçük", icon: "🔡", convert: caseConverters.lowercase },
        { id: "uppercase", label: "Uppercase", description: "TÜM HARFLER BÜYÜK", icon: "🔠", convert: caseConverters.uppercase },
        { id: "capitalize", label: "Capitalize", description: "Her Kelimenin İlk Harfi Büyük", icon: "📝", convert: caseConverters.capitalize },
        { id: "titlecase", label: "Title Case", description: "Her Kelimenin İlk Harfi Büyük (İstisnalar Hariç)", icon: "📰", convert: caseConverters.titlecase },
        { id: "sentencecase", label: "Sentence Case", description: "Cümlenin ilk harfi büyük", icon: "📄", convert: caseConverters.sentencecase },
        { id: "alternating", label: "Alternating", description: "AlTeRnAtİf KaRaKtEr", icon: "🔀", convert: caseConverters.alternating },
        { id: "inverse", label: "Inverse", description: "bÜYÜK KÜÇÜK TERSİ", icon: "🔄", convert: caseConverters.inverse },
        { id: "camelcase", label: "Camel Case", description: "camelCaseDönüşüm", icon: "🐫", convert: caseConverters.camelcase },
        { id: "pascalcase", label: "Pascal Case", description: "PascalCaseDönüşüm", icon: "📐", convert: caseConverters.pascalcase },
        { id: "snakecase", label: "Snake Case", description: "snake_case_dönüşüm", icon: "🐍", convert: caseConverters.snakecase },
        { id: "kebabcase", label: "Kebab Case", description: "kebab-case-dönüşüm", icon: "🍢", convert: caseConverters.kebabcase },
        { id: "constantcase", label: "Constant Case", description: "CONSTANT_CASE_DÖNÜŞÜM", icon: "🔷", convert: caseConverters.constantcase },
    ]

    // Dönüşüm işlemi
    const convertText = useCallback((text: string, caseId: CaseType) => {
        if (!text.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: "Metin girin"
            })
            return
        }

        try {
            const converter = caseConverters[caseId]
            const result = converter(text)
            setOutput(result)

            const charCount = result.length
            const wordCount = result.split(/\s+/).filter(w => w.length > 0).length

            setStatus({
                type: "ok",
                msg: `✅ ${caseOptions.find(c => c.id === caseId)?.label} dönüşümü tamamlandı`,
                meta: `${charCount} karakter · ${wordCount} kelime`
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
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
        debounce.current = setTimeout(() => convertText(val, selectedCase), 300)
    }, [selectedCase, convertText])

    // Case değişikliği
    const onCaseChange = useCallback((caseId: CaseType) => {
        setSelectedCase(caseId)
        convertText(input, caseId)
    }, [input, convertText])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            convertText(SAMPLE_TEXT, selectedCase)
        }
    }, [selectedCase, convertText])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: "Metin girip dönüşüm tipini seçin"
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        convertText(SAMPLE_TEXT, selectedCase)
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
            convertText(text, selectedCase)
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

    // Seçili case'in bilgileri
    const selectedCaseInfo = caseOptions.find(c => c.id === selectedCase)

    return (
        <div className="space-y-4">
            {/* Case buttons */}
            <div className="flex flex-wrap gap-1.5">
                {caseOptions.map((option) => (
                    <button
                        key={option.id}
                        onClick={() => onCaseChange(option.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            selectedCase === option.id
                                ? "bg-indigo-500/20 border border-indigo-500/30 text-indigo-300"
                                : "bg-white/5 hover:bg-white/10 border border-white/10 text-white/40 hover:text-white/60"
                        }`}
                        title={option.description}
                    >
                        <span className="mr-1">{option.icon}</span>
                        {option.label}
                    </button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <button
                    onClick={() => convertText(input, selectedCase)}
                    className="h-8 px-4 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                >
                    Dönüştür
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

            {/* Selected case info */}
            {selectedCaseInfo && (
                <div className="flex items-center gap-2 text-xs text-white/40">
                    <span>{selectedCaseInfo.icon}</span>
                    <span className="font-medium text-white/60">{selectedCaseInfo.label}:</span>
                    <span>{selectedCaseInfo.description}</span>
                </div>
            )}

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-white/30 ml-auto">{status.meta}</span>}
            </div>

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Giriş</span>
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
                        placeholder="Metin girin..."
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed bg-transparent text-white resize-none outline-none placeholder:text-white/20"
                    />
                </div>

                {/* Output */}
                <div className="flex flex-col bg-[#1a1d27] border border-white/8 rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#22263a] border-b border-white/8 shrink-0">
                        <span className="text-xs font-medium tracking-widest text-white/30 uppercase">Çıktı</span>
                        <div className="flex gap-1">
                            <button
                                onClick={copyOutput}
                                className="text-xs text-white/30 hover:text-white border border-white/10 rounded px-2 py-0.5 transition-colors"
                            >
                                Kopyala
                            </button>
                        </div>
                    </div>
                    <div className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-white/90 break-all">
              {output || "Dönüşüm sonucu burada görünecek..."}
            </span>
                    </div>
                </div>
            </div>

            {/* Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="bg-[#1a1d27] border border-white/8 rounded-lg p-3 text-center">
                    <div className="text-xs text-white/30">Karakter</div>
                    <div className="text-lg font-mono text-white/80">{output.length || 0}</div>
                </div>
                <div className="bg-[#1a1d27] border border-white/8 rounded-lg p-3 text-center">
                    <div className="text-xs text-white/30">Kelime</div>
                    <div className="text-lg font-mono text-white/80">
                        {output ? output.split(/\s+/).filter(w => w.length > 0).length : 0}
                    </div>
                </div>
                <div className="bg-[#1a1d27] border border-white/8 rounded-lg p-3 text-center">
                    <div className="text-xs text-white/30">Satır</div>
                    <div className="text-lg font-mono text-white/80">
                        {output ? output.split('\n').filter(l => l.length > 0).length : 0}
                    </div>
                </div>
                <div className="bg-[#1a1d27] border border-white/8 rounded-lg p-3 text-center">
                    <div className="text-xs text-white/30">Boşluk</div>
                    <div className="text-lg font-mono text-white/80">
                        {output ? (output.match(/\s/g) || []).length : 0}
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