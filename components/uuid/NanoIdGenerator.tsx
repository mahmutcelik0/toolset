"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useEffect, useRef } from "react"
import { nanoid, customAlphabet } from "nanoid"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardHeader } from "@/components/ui/card"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

type AlphabetType = "default" | "numbers" | "letters" | "alphanumeric" | "hex" | "custom"

export default function NanoIdGenerator({ t }: { t: Dictionary["components"]["other"] }) {
    const [nanoId, setNanoId] = useState<string>("")
    const [count, setCount] = useState<number>(1)
    const [ids, setIds] = useState<string[]>([])
    const [length, setLength] = useState<number>(21)
    const [alphabetType, setAlphabetType] = useState<AlphabetType>("default")
    const [customAlphabetStr, setCustomAlphabetStr] = useState<string>("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.clickTheButtonToGenerate
    })
    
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
                msg: t.invalidAlphabet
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
                msg: t.nanoIdGenerated,
                meta: format(t.charsAlphabet, { count: id.length, alphabet: alphabetType })
            })
            return id
        } catch (e) {
            const error = e as Error
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
            return ""
        }
    }, [generateNanoId, alphabets, t])

    // Çoklu Nano ID oluştur
    const generateMultipleIds = useCallback((size: number, alphabetType: AlphabetType, upperCase: boolean, count: number) => {
        const alphabet = alphabets[alphabetType]
        if (!alphabet || alphabet.length === 0) {
            setStatus({
                type: "error",
                msg: t.invalidAlphabet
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
                msg: format(t.nanoGenerated, { count }),
                meta: format(t.charsAlphabet, { count: size, alphabet: alphabetType })
            })
            return ids
        } catch (e) {
            const error = e as Error
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
            return []
        }
    }, [generateNanoId, alphabets, t])

    // Ana oluşturma fonksiyonu
    const generate = useCallback(() => {
        const currentAlphabet = alphabetType === "custom" ? customAlphabetStr : alphabets[alphabetType]
        if (!currentAlphabet || currentAlphabet.length === 0) {
            setStatus({
                type: "error",
                msg: t.invalidAlphabet
            })
            return
        }


        if (count === 1) {
            generateSingleId(length, alphabetType, isUpperCase)
        } else {
            generateMultipleIds(length, alphabetType, isUpperCase, count)
        }
    }, [length, alphabetType, isUpperCase, count, customAlphabetStr, alphabets, generateSingleId, generateMultipleIds, t])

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
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala - Tek
    const copySingle = () => {
        if (!nanoId) {
            showToast(t.noIdToCopy)
            return
        }
        navigator.clipboard.writeText(nanoId).then(() => showToast(t.copied))
    }

    // Kopyala - Çoklu
    const copyMultiple = (id: string, index: number) => {
        navigator.clipboard.writeText(id).then(() => {
            setCopiedIndex(index)
            showToast(format(t.itemCopied, { number: index + 1 }))
            setTimeout(() => setCopiedIndex(null), 1500)
        })
    }

    // Hepsini kopyala
    const copyAll = () => {
        if (ids.length === 0) {
            showToast(t.noIdToCopy)
            return
        }
        const text = ids.join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(format(t.idsCopied, { count: ids.length })))
    }

    // ID'leri indir
    const downloadIds = () => {
        if (ids.length === 0 && !nanoId) {
            showToast(t.noIdToDownload)
            return
        }
        const text = ids.length > 0 ? ids.join('\n') : nanoId
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        a.download = `nanoids_${Date.now()}.txt`
        a.click()
        showToast(t.downloading)
    }

    // Temizle
    const doClear = () => {
        setNanoId("")
        setIds([])
        setStatus({
            type: "idle",
            msg: t.clickTheButtonToGenerate
        })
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

    // Zamanlayıcı, alfabe güncellendikten sonraki fonksiyonu çağırmalı
    const latestGenerate = useRef(generate)
    useEffect(() => {
        latestGenerate.current = generate
    })

    // Alfabe değişikliği
    const onAlphabetChange = (type: AlphabetType) => {
        setAlphabetType(type)
        if (type !== "custom") {
            setTimeout(() => latestGenerate.current(), 100)
        }
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={generate}
                    
                >
                    {count === 1 ? t.generate : format(t.generateMany, { count })}
                </Button>
                <div className="w-px h-5 bg-foreground/10" />
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}
                </Button>
                <Button variant="outline"
                    onClick={downloadIds}
                    
                >
                    {t.download}
                </Button>
            </div>

            {/* Options */}
            <div className="flex flex-wrap items-center gap-4 p-3 bg-card border border-border rounded-lg">
                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.count}</label>
                    <NativeSelect
                        value={count}
                        onChange={(e) => setCount(parseInt(e.target.value))}
                        
                    >
                        {[1, 5, 10, 25, 50, 100].map((num) => (
                            <NativeSelectOption key={num} value={num}>{num}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.length}</label>
                    <NativeSelect
                        value={length}
                        onChange={(e) => setLength(parseInt(e.target.value))}
                        
                    >
                        {[6, 8, 10, 12, 16, 21, 32, 64].map((num) => (
                            <NativeSelectOption key={num} value={num}>{num}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </div>

                <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground">{t.alphabet}</label>
                    <NativeSelect
                        value={alphabetType}
                        onChange={(e) => onAlphabetChange(e.target.value as AlphabetType)}
                        
                    >
                        <NativeSelectOption value="default">{t.default}</NativeSelectOption>
                        <NativeSelectOption value="alphanumeric">{t.alphanumeric}</NativeSelectOption>
                        <NativeSelectOption value="letters">{t.letters}</NativeSelectOption>
                        <NativeSelectOption value="numbers">{t.numbers}</NativeSelectOption>
                        <NativeSelectOption value="hex">Hex</NativeSelectOption>
                        <NativeSelectOption value="custom">{t.custom}</NativeSelectOption>
                    </NativeSelect>
                </div>

                {alphabetType === "custom" && (
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-muted-foreground">{t.characters}</label>
                        <Input
                            type="text"
                            value={customAlphabetStr}
                            onChange={(e) => setCustomAlphabetStr(e.target.value)}
                            className="text-sm w-48"
                            placeholder="ABCDEFGH..."
                        />
                    </div>
                )}

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={isUpperCase}
                        onCheckedChange={(checked) => {
                            setIsUpperCase(checked)
                            if (nanoId) {
                                setNanoId(checked ? nanoId.toUpperCase() : nanoId.toLowerCase())
                            }
                            if (ids.length > 0) {
                                setIds(ids.map(id => checked ? id.toUpperCase() : id.toLowerCase()))
                            }
                        }}
                        
                    />
                    {t.uppercase}
                </label>

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={autoGenerate}
                        onCheckedChange={(checked) => setAutoGenerate(checked)}
                        
                    />
                    {t.autoGenerate}
                </label>

                <span className="text-xs text-muted-foreground/80 ml-auto">
          Nano ID · {length} {t.charsWord}
        </span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Single ID */}
            {count === 1 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">Nano ID</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copySingle}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="p-4 font-mono text-sm">
            <span className="text-warning break-all">
              {nanoId || t.clickTheButtonToGenerate2}
            </span>
                    </div>
                </Card>
            )}

            {/* Multiple IDs */}
            {count > 1 && ids.length > 0 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {ids.length} Nano ID
            </span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyAll}
                                
                            >
                                {t.copyAll3}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="p-4 max-h-64 overflow-auto space-y-1">
                        {ids.map((id, index) => (
                            <div
                                key={index}
                                className={`flex items-center justify-between p-2 rounded-lg transition-colors ${
                                    copiedIndex === index ? 'bg-success/20' : 'hover:bg-foreground/5'
                                }`}
                            >
                <span className="font-mono text-sm text-foreground/80 break-all">
                  #{index + 1} {id}
                </span>
                                <Button variant="outline" size="xs"
                                    onClick={() => copyMultiple(id, index)}
                                    className="ml-2 shrink-0"
                                >
                                    {copiedIndex === index ? '✅' : '📋'}
                                </Button>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.whatIsNanoId}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>{t.nanoIdASmallSecure}</div>
                        <div>{t.default21Characters126Bit}</div>
                        <div>{t.alphabetAZAZ}</div>
                        <div>{t.cryptographicallySecure}</div>
                        <div>{t.fasterThanUuid}</div>
                    </div>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">Nano ID vs UUID</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>{t.nanoLength}</div>
                        <div>{t.uuidLengthInfo}</div>
                        <div>{t.nanoIdIs40Shorter}</div>
                        <div>{t.nanoIdIsUrlFriendly}</div>
                        <div>{t.nanoIdIsFaster}</div>
                    </div>
                </Card>
            </div>

        </div>
    )
}