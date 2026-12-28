"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useEffect, useRef } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardHeader } from "@/components/ui/card"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function UuidGenerator({ t }: { t: Dictionary["components"]["other"] }) {
    const [uuid, setUuid] = useState<string>("")
    const [count, setCount] = useState<number>(1)
    const [uuids, setUuids] = useState<string[]>([])
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.clickTheButtonToGenerate3
    })
    
    const [isUpperCase, setIsUpperCase] = useState<boolean>(false)
    const [autoGenerate, setAutoGenerate] = useState<boolean>(false)
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
    const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

    // UUID v4 oluştur
    const generateUUID = useCallback((): string => {
        return crypto.randomUUID()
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
            msg: t.uuidGenerated,
            meta: format(t.uuidLength, { count: id.length })
        })
        return id
    }, [generateUuidWithCase, t])

    // Çoklu UUID oluştur
    const generateMultipleUuids = useCallback((upperCase: boolean, count: number) => {
        const ids: string[] = []
        for (let i = 0; i < count; i++) {
            ids.push(generateUuidWithCase(upperCase))
        }
        setUuids(ids)
        setStatus({
            type: "ok",
            msg: format(t.uuidsGenerated, { count }),
            meta: format(t.uuidCount, { count: ids.length })
        })
        return ids
    }, [generateUuidWithCase, t])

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
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala - Tek
    const copySingle = () => {
        if (!uuid) {
            showToast(t.noUuidToCopy)
            return
        }
        navigator.clipboard.writeText(uuid).then(() => showToast(t.copied))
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
        if (uuids.length === 0) {
            showToast(t.noUuidToCopy)
            return
        }
        const text = uuids.join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(format(t.uuidsCopied, { count: uuids.length })))
    }

    // UUID'leri indir
    const downloadUuids = () => {
        if (uuids.length === 0 && !uuid) {
            showToast(t.noUuidToDownload)
            return
        }
        const text = uuids.length > 0 ? uuids.join('\n') : uuid
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
        a.download = `uuids_${Date.now()}.txt`
        a.click()
        showToast(t.downloading)
    }

    // Temizle
    const doClear = () => {
        setUuid("")
        setUuids([])
        setStatus({
            type: "idle",
            msg: t.clickTheButtonToGenerate3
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

    // UUID v4 format kontrolü
    const isValidUuid = (id: string): boolean => {
        const regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        return regex.test(id)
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
                    onClick={downloadUuids}
                    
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

                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={isUpperCase}
                        onCheckedChange={(checked) => {
                            setIsUpperCase(checked)
                            // Mevcut UUID'leri güncelle
                            if (uuid) {
                                setUuid(checked ? uuid.toUpperCase() : uuid.toLowerCase())
                            }
                            if (uuids.length > 0) {
                                setUuids(uuids.map(id => checked ? id.toUpperCase() : id.toLowerCase()))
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
          UUID v4 · {count === 1 ? '32' : `${count} x 32`} {t.charsWord}
        </span>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Single UUID */}
            {count === 1 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">UUID</span>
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
              {uuid || t.clickTheButtonToGenerate4}
            </span>
                        {uuid && isValidUuid(uuid) && (
                            <span className="ml-2 text-xs text-success">v4</span>
                        )}
                    </div>
                </Card>
            )}

            {/* Multiple UUIDs */}
            {count > 1 && uuids.length > 0 && (
                <Card className="gap-0 py-0">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {uuids.length} UUID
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
                        {uuids.map((id, index) => (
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

            {/* UUID Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.whatIsUuidV4}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>📌 UUID = Universally Unique Identifier</div>
                        <div>{t.n128Bit32HexCharacters}</div>
                        <div>📋 {t.formatLabel}: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx</div>
                        <div>{t.cryptographicallySecureRandom}</div>
                        <div>{t.collisionsAreExtremelyUnlikely}</div>
                    </div>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.useCases}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div>{t.databasePrimaryKey}</div>
                        <div>{t.apiRequestId}</div>
                        <div>{t.sessionTokenId}</div>
                        <div>{t.messageId}</div>
                        <div>{t.fileResourceId}</div>
                    </div>
                </Card>
            </div>

        </div>
    )
}