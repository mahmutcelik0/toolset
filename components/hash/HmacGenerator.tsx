"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"

const SAMPLE_TEXT = "Hello World! This is an HMAC test message."
const SAMPLE_SECRET = "my-secret-key-123"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

type HashAlgorithm = "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512"

export default function HmacGenerator({ t }: { t: Dictionary["components"]["hash"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [secret, setSecret] = useState<string>(SAMPLE_SECRET)
    const [output, setOutput] = useState<string>("")
    const [algorithm, setAlgorithm] = useState<HashAlgorithm>("SHA-256")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.hmacHint
    })
    
    const [isUpperCase, setIsUpperCase] = useState<boolean>(false)
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // HMAC oluştur
    const generateHmac = useCallback(async (text: string, key: string, algo: HashAlgorithm): Promise<string> => {
        if (!text || !key) return ""

        const encoder = new TextEncoder()
        const keyData = encoder.encode(key)
        const messageData = encoder.encode(text)

        // CryptoKey oluştur
        const cryptoKey = await crypto.subtle.importKey(
            'raw',
            keyData,
            { name: 'HMAC', hash: { name: algo } },
            false,
            ['sign']
        )

        // HMAC imzası oluştur
        const signature = await crypto.subtle.sign(
            'HMAC',
            cryptoKey,
            messageData
        )

        const hashArray = Array.from(new Uint8Array(signature))
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')

        return hashHex
    }, [])

    // HMAC işlemi
    const processHash = useCallback(async (text: string, key: string, algo: HashAlgorithm, upperCase: boolean) => {
        if (!text.trim() || !key.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: !text.trim() && !key.trim() ? t.enterTextSecret : !text.trim() ? t.enterText : t.enterSecret
            })
            return
        }

        setIsLoading(true)

        try {
            const hash = await generateHmac(text, key, algo)
            const finalHash = upperCase ? hash.toUpperCase() : hash.toLowerCase()
            setOutput(finalHash)

            const algoName = algo.replace('SHA-', '')
            setStatus({
                type: "ok",
                msg: format(t.hmacDone, { bits: algoName }),
                meta: format(t.hashAlgo, { count: hash.length, algo })
            })
        } catch (e) {
            const error = e as Error
            setOutput("")
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        } finally {
            setIsLoading(false)
        }
    }, [generateHmac, t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processHash(val, secret, algorithm, isUpperCase), 500)
    }, [secret, algorithm, isUpperCase, processHash])

    // Secret değişikliği
    const onSecretChange = useCallback((val: string) => {
        setSecret(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processHash(input, val, algorithm, isUpperCase), 500)
    }, [input, algorithm, isUpperCase, processHash])

    // Algoritma değişikliği
    const onAlgorithmChange = useCallback((algo: HashAlgorithm) => {
        setAlgorithm(algo)
        if (input.trim() && secret.trim()) {
            processHash(input, secret, algo, isUpperCase)
        }
    }, [input, secret, isUpperCase, processHash])

    // Upper case değişikliği
    const onUpperCaseChange = useCallback((val: boolean) => {
        setIsUpperCase(val)
        if (input.trim() && secret.trim() && output) {
            // Sadece output'u güncelle
            processHash(input, secret, algorithm, val)
        }
    }, [input, secret, algorithm, output, processHash])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            processHash(SAMPLE_TEXT, SAMPLE_SECRET, algorithm, isUpperCase)
        }
    }, [algorithm, isUpperCase, processHash])

    // Temizle
    const doClear = () => {
        setInput("")
        setSecret("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: t.hmacHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        setSecret(SAMPLE_SECRET)
        processHash(SAMPLE_TEXT, SAMPLE_SECRET, algorithm, isUpperCase)
    }

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyOutput = () => {
        if (!output) {
            showToast(t.noHmac)
            return
        }
        navigator.clipboard.writeText(output).then(() => showToast(t.copied))
    }

    // Yapıştır
    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setInput(text)
            processHash(text, secret, algorithm, isUpperCase)
        } catch {
            showToast(t.clipboardError)
        }
    }

    // Secret yapıştır
    const handlePasteSecret = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setSecret(text)
            processHash(input, text, algorithm, isUpperCase)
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

    // Algoritma seçenekleri
    const algorithms: HashAlgorithm[] = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"]

    // Algoritma bilgileri
    const getAlgorithmInfo = (algo: HashAlgorithm) => {
        const info = {
            "SHA-1": { bit: 160, char: 40, security: "⚠️" },
            "SHA-256": { bit: 256, char: 64, security: "✅" },
            "SHA-384": { bit: 384, char: 96, security: "✅" },
            "SHA-512": { bit: 512, char: 128, security: "✅" },
        }
        return info[algo]
    }

    const algoInfo = getAlgorithmInfo(algorithm)

    return (
        <div className="space-y-4">
            {/* Algorithm Selector */}
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">{t.algorithm}</span>
                {algorithms.map((algo) => (
                    <Button variant={algorithm === algo ? "secondary" : "outline"} size="xs"
                        key={algo}
                        onClick={() => onAlgorithmChange(algo)}
                        className="font-mono"
                    >
                        {algo}
                        <span className="text-[10px] ml-1 text-muted-foreground/80">
              ({format(t.bitValue, { n: getAlgorithmInfo(algo).bit })})
            </span>
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processHash(input, secret, algorithm, isUpperCase)}
                    disabled={isLoading}
                    
                >
                    {isLoading ? t.generating : t.generateHmac}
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
                <span className="text-xs text-muted-foreground/80 ml-2">
          {algorithm}: {format(t.bitValue, { n: algoInfo.bit })} ({algoInfo.char}{" "}{t.charsClose}{" "}{algoInfo.security}
        </span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Editor panes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Input - Message */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.text}</span>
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
                        className="flex-1 min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Input - Secret */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.secretKeyLabel}</span>
                        <Button variant="outline" size="xs"
                            onClick={handlePasteSecret}
                            
                        >
                            {t.paste}
                        </Button>
                    </CardHeader>
                    <Input
                        type="text"
                        value={secret}
                        onChange={(e) => onSecretChange(e.target.value)}
                        placeholder={t.enterSecretKey}
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
            </div>

            {/* Output */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
          <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
            {format(t.hashOf, { name: `HMAC-${algorithm.replace('SHA-', '')}` })}
          </span>
                    <div className="flex gap-1">
                        <Button variant="outline" size="xs"
                            onClick={copyOutput}
                            
                        >
                            {t.copy}
                        </Button>
                    </div>
                </CardHeader>
                <div className="min-h-24 p-4 font-mono text-sm leading-relaxed overflow-auto">
          <span className="text-warning break-all">
            {output || t.hmacPlaceholder}
          </span>
                </div>
            </Card>

            {/* HMAC Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.whatIsHmac}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>{t.hmacMeaning}</div>
                        <div>{t.hmacIntegrity}</div>
                        <div>{t.hmacKey}</div>
                        <div>{t.hmacUsedIn}</div>
                    </div>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.useCases}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>{t.useApi}</div>
                        <div>{t.useJwt}</div>
                        <div>{t.useOauth}</div>
                        <div>{t.useIntegrity}</div>
                    </div>
                </Card>
            </div>

        </div>
    )
}