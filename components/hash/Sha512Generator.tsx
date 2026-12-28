"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

const SAMPLE_TEXT = `The quick brown fox jumps over the lazy dog.
Hello World! This is a SHA-512 test text.
1234567890 !@#$%^&*()`

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function Sha512Generator({ t }: { t: Dictionary["components"]["hash"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.sha512Hint
    })
    
    const [isUpperCase, setIsUpperCase] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // SHA-512 hash fonksiyonu (Web Crypto API kullanarak)
    const generateSha512 = useCallback(async (text: string): Promise<string> => {
        if (!text) return ""

        const encoder = new TextEncoder()
        const data = encoder.encode(text)

        // Web Crypto API ile SHA-512 hash oluştur
        const hashBuffer = await crypto.subtle.digest('SHA-512', data)
        const hashArray = Array.from(new Uint8Array(hashBuffer))
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

        return hashHex
    }, [])

    // Hash işlemi
    const processHash = useCallback(async (text: string, upperCase: boolean) => {
        if (!text.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.enterText
            })
            return
        }

        try {
            const hash = await generateSha512(text)
            const finalHash = upperCase ? hash.toUpperCase() : hash.toLowerCase()
            setOutput(finalHash)

            setStatus({
                type: "ok",
                msg: t.sha512Done,
                meta: format(t.hashMeta, { count: hash.length, input: text.length })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [generateSha512, t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processHash(val, isUpperCase), 300)
    }, [isUpperCase, processHash])

    // Upper case değişikliği
    const onUpperCaseChange = useCallback((val: boolean) => {
        setIsUpperCase(val)
        processHash(input, val)
    }, [input, processHash])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            processHash(SAMPLE_TEXT, isUpperCase)
        }
    }, [isUpperCase, processHash])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: t.sha512Hint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        processHash(SAMPLE_TEXT, isUpperCase)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast(t.noHash)
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            processHash(text, isUpperCase)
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

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processHash(input, isUpperCase)}
                    
                >
                    {t.generateSha512}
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

            {/* Options */}
            <div className="flex flex-wrap gap-4 p-3 bg-card border border-border rounded-lg">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={isUpperCase}
                        onCheckedChange={(checked) => onUpperCaseChange(checked)}
                        
                    />
                    {t.uppercase}
                </label>
                <span className="text-xs text-muted-foreground/80 ml-2">{t.sha512Size}</span>
            </div>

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
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.textInput}</span>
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
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{format(t.hashOf, { name: "SHA-512" })}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 min-h-48 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-warning break-all">
              {output || t.hashPlaceholder}
            </span>
                    </div>
                </Card>
            </div>

            {/* SHA-512 Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.sha512Info}</span>
                </div>
                <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.algorithmTitle}</span>
                        <br />SHA-512 (Secure Hash Algorithm 512)
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.bitLength}</span>
                        <br />{format(t.bitValue, { n: 512 })}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.characterTitle}</span>
                        <br />{t.hex128}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.usage}</span>
                        <br />{t.strongestHash}
                    </div>
                </div>
            </Card>

            {/* Hash Karşılaştırma Tablosu */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.hashComparison}</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead>
                        <tr className="border-b border-border">
                            <th className="px-4 py-2 text-left text-muted-foreground/80 font-medium">{t.algorithmTitle}</th>
                            <th className="px-4 py-2 text-left text-muted-foreground/80 font-medium">{t.bitColumn}</th>
                            <th className="px-4 py-2 text-left text-muted-foreground/80 font-medium">{t.characterTitle}</th>
                            <th className="px-4 py-2 text-left text-muted-foreground/80 font-medium">{t.secure}</th>
                        </tr>
                        </thead>
                        <tbody>
                        <tr className="border-b border-border">
                            <td className="px-4 py-2 text-muted-foreground">MD5</td>
                            <td className="px-4 py-2 text-muted-foreground">128</td>
                            <td className="px-4 py-2 text-muted-foreground">32</td>
                            <td className="px-4 py-2 text-destructive">❌</td>
                        </tr>
                        <tr className="border-b border-border">
                            <td className="px-4 py-2 text-muted-foreground">SHA-1</td>
                            <td className="px-4 py-2 text-muted-foreground">160</td>
                            <td className="px-4 py-2 text-muted-foreground">40</td>
                            <td className="px-4 py-2 text-warning">⚠️</td>
                        </tr>
                        <tr className="border-b border-border">
                            <td className="px-4 py-2 text-muted-foreground">SHA-256</td>
                            <td className="px-4 py-2 text-muted-foreground">256</td>
                            <td className="px-4 py-2 text-muted-foreground">64</td>
                            <td className="px-4 py-2 text-success">✅</td>
                        </tr>
                        <tr>
                            <td className="px-4 py-2 text-muted-foreground font-medium">SHA-512</td>
                            <td className="px-4 py-2 text-muted-foreground font-medium">512</td>
                            <td className="px-4 py-2 text-muted-foreground font-medium">128</td>
                            <td className="px-4 py-2 text-success font-medium">✅</td>
                        </tr>
                        </tbody>
                    </table>
                </div>
            </Card>

        </div>
    )
}