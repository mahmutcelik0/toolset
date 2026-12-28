"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { camelCase, capitalizeWords, constantCase, kebabCase, pascalCase, sentenceCase, snakeCase } from "@/lib/text"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `hello world! this is a case converter test text.`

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

export default function CaseConverter({ t }: { t: Dictionary["components"]["text"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [selectedCase, setSelectedCase] = useState<CaseType>("lowercase")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.caseHint
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Case dönüşüm fonksiyonları
    const caseConverters: Record<CaseType, (text: string) => string> = {
        lowercase: (text: string) => text.toLowerCase(),

        uppercase: (text: string) => text.toUpperCase(),

        capitalize: capitalizeWords,

        titlecase: (text: string) => {
            const exceptions = ['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']
            return text.toLowerCase().split(' ').map((word, index) => {
                if (index === 0 || !exceptions.includes(word)) {
                    return word.charAt(0).toUpperCase() + word.slice(1)
                }
                return word
            }).join(' ')
        },

        sentencecase: sentenceCase,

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

        camelcase: camelCase,

        pascalcase: pascalCase,

        snakecase: snakeCase,

        kebabcase: kebabCase,

        constantcase: constantCase,
    }

    // Case option listesi
    const caseOptions: CaseOption[] = [
        { id: "lowercase", label: t.lblLower, description: t.descLower, icon: "🔡", convert: caseConverters.lowercase },
        { id: "uppercase", label: t.lblUpper, description: t.descUpper, icon: "🔠", convert: caseConverters.uppercase },
        { id: "capitalize", label: t.lblCapitalize, description: t.descCapitalize, icon: "📝", convert: caseConverters.capitalize },
        { id: "titlecase", label: t.lblTitle, description: t.descTitle, icon: "📰", convert: caseConverters.titlecase },
        { id: "sentencecase", label: t.lblSentence, description: t.descSentence, icon: "📄", convert: caseConverters.sentencecase },
        { id: "alternating", label: t.lblAlternating, description: t.descAlternating, icon: "🔀", convert: caseConverters.alternating },
        { id: "inverse", label: t.lblInverse, description: t.descInverse, icon: "🔄", convert: caseConverters.inverse },
        { id: "camelcase", label: "Camel Case", description: t.descCamel, icon: "🐫", convert: caseConverters.camelcase },
        { id: "pascalcase", label: "Pascal Case", description: t.descPascal, icon: "📐", convert: caseConverters.pascalcase },
        { id: "snakecase", label: "Snake Case", description: t.descSnake, icon: "🐍", convert: caseConverters.snakecase },
        { id: "kebabcase", label: "Kebab Case", description: t.descKebab, icon: "🍢", convert: caseConverters.kebabcase },
        { id: "constantcase", label: "Constant Case", description: t.descConstant, icon: "🔷", convert: caseConverters.constantcase },
    ]

    // Dönüşüm işlemi
    const convertText = useCallback((text: string, caseId: CaseType) => {
        if (!text.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.enterText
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
                msg: format(t.caseDone, { label: caseOptions.find(c => c.id === caseId)?.label ?? '' }),
                meta: format(t.charsWordsMeta, { chars: charCount, words: wordCount })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [t])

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
            msg: t.caseHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        convertText(SAMPLE_TEXT, selectedCase)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast(t.noText)
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            convertText(text, selectedCase)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-success"
        if (status.type === "error") return "bg-destructive"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-success"
        if (status.type === "error") return "text-destructive"
        return "text-muted-foreground"
    }

    // Seçili case'in bilgileri
    const selectedCaseInfo = caseOptions.find(c => c.id === selectedCase)

    return (
        <div className="space-y-4">
            {/* Case buttons */}
            <div className="flex flex-wrap gap-1.5">
                {caseOptions.map((option) => (
                    <Button variant={selectedCase === option.id ? "secondary" : "outline"} size="xs"
                        key={option.id}
                        onClick={() => onCaseChange(option.id)}
                        
                        title={option.description}
                    >
                        <span className="mr-1">{option.icon}</span>
                        {option.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => convertText(input, selectedCase)}
                    
                >
                    {t.convert}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}
                </Button>
                <Button variant="outline"
                    onClick={doLoadSample}
                    
                >
                    {t.sample}
                </Button>
                <Button variant="outline"
                    onClick={copyOutput}
                    
                >
                    {t.copy}
                </Button>
            </div>

            {/* Selected case info */}
            {selectedCaseInfo && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{selectedCaseInfo.icon}</span>
                    <span className="font-medium text-muted-foreground">{selectedCaseInfo.label}:</span>
                    <span>{selectedCaseInfo.description}</span>
                </div>
            )}

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.input}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePaste}
                            
                        >
                            {t.paste}
                        </Button>
                    </CardHeader>
                    <Textarea
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder={t.enterTextPlaceholder}
                        spellCheck={false}
                        className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.output}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-foreground/90 break-all">
              {output || t.convertedHere}
            </span>
                    </div>
                </Card>
            </div>

            {/* Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <div className="bg-card border border-border rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground/80">{t.characterTitle}</div>
                    <div className="text-lg font-mono text-foreground/80">{output.length || 0}</div>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground/80">{t.wordTitle}</div>
                    <div className="text-lg font-mono text-foreground/80">
                        {output ? output.split(/\s+/).filter(w => w.length > 0).length : 0}
                    </div>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground/80">{t.lineTitle}</div>
                    <div className="text-lg font-mono text-foreground/80">
                        {output ? output.split('\n').filter(l => l.length > 0).length : 0}
                    </div>
                </div>
                <div className="bg-card border border-border rounded-lg p-3 text-center">
                    <div className="text-xs text-muted-foreground/80">{t.spaceTitle}</div>
                    <div className="text-lg font-mono text-foreground/80">
                        {output ? (output.match(/\s/g) || []).length : 0}
                    </div>
                </div>
            </div>

        </div>
    )
}