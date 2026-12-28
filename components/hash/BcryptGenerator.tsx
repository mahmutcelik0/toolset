"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import bcrypt from "bcryptjs"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

const SAMPLE_TEXT = "MySecurePassword123!"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

export default function BcryptGenerator({ t }: { t: Dictionary["components"]["hash"] }) {
    const [input, setInput] = useState<string>(SAMPLE_TEXT)
    const [output, setOutput] = useState<string>("")
    const [saltRounds, setSaltRounds] = useState<number>(10)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.bcryptHint
    })
    
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // BCrypt hash oluştur
    const generateBcrypt = useCallback(async (text: string, rounds: number): Promise<string> => {
        if (!text) return ""

        const salt = await bcrypt.genSalt(rounds)
        const hash = await bcrypt.hash(text, salt)

        return hash
    }, [])

    // Hash işlemi
    const processHash = useCallback(async (text: string, rounds: number) => {
        if (!text.trim()) {
            setOutput("")
            setStatus({
                type: "idle",
                msg: t.enterText
            })
            return
        }

        setIsLoading(true)

        try {
            const hash = await generateBcrypt(text, rounds)
            setOutput(hash)

            setStatus({
                type: "ok",
                msg: t.bcryptDone,
                meta: format(t.hashRounds, { count: hash.length, rounds })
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
    }, [generateBcrypt, t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => processHash(val, saltRounds), 500)
    }, [saltRounds, processHash])

    // Salt rounds değişikliği
    const onSaltRoundsChange = useCallback((val: number) => {
        setSaltRounds(val)
        if (input.trim()) {
            processHash(input, val)
        }
    }, [input, processHash])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            processHash(SAMPLE_TEXT, saltRounds)
        }
    }, [saltRounds, processHash])

    // Temizle
    const doClear = () => {
        setInput("")
        setOutput("")
        setStatus({
            type: "idle",
            msg: t.bcryptHint
        })
    }

    // Örnek yükle
    const doLoadSample = () => {
        setInput(SAMPLE_TEXT)
        processHash(SAMPLE_TEXT, saltRounds)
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
            processHash(text, saltRounds)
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

    // Salt rounds önerileri
    const saltRoundOptions = [4, 6, 8, 10, 12, 14, 16]

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => processHash(input, saltRounds)}
                    disabled={isLoading}
                    
                >
                    {isLoading ? t.generating : t.generateBcrypt}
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

            {/* Salt Rounds */}
            <div className="flex flex-wrap items-center gap-3 p-3 bg-card border border-border rounded-lg">
                <span className="text-xs text-muted-foreground">{t.saltRounds}</span>
                <div className="flex flex-wrap gap-1">
                    {saltRoundOptions.map((round) => (
                        <Button variant={saltRounds === round ? "secondary" : "outline"} size="xs"
                            key={round}
                            onClick={() => onSaltRoundsChange(round)}
                            className="font-mono"
                        >
                            {round}
                        </Button>
                    ))}
                </div>
                <span className="text-xs text-muted-foreground/80 ml-2">{t.recommendedRounds}</span>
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
                    <Input
                        type="text"
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder={t.enterTextPlaceholder}
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Output */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{format(t.hashOf, { name: "BCrypt" })}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyOutput}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="flex-1 min-h-24 p-4 font-mono text-sm leading-relaxed overflow-auto">
            <span className="text-warning break-all">
              {output || t.hashPlaceholder}
            </span>
                    </div>
                </Card>
            </div>

            {/* BCrypt Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.bcryptInfo}</span>
                    </div>
                    <div className="p-4 grid grid-cols-2 gap-2 text-xs">
                        <div className="text-muted-foreground">
                            <span className="text-muted-foreground font-medium">{t.algorithmTitle}</span>
                            <br />BCrypt
                        </div>
                        <div className="text-muted-foreground">
                            <span className="text-muted-foreground font-medium">{t.basis}</span>
                            <br />Blowfish cipher
                        </div>
                        <div className="text-muted-foreground">
                            <span className="text-muted-foreground font-medium">{t.salt}</span>
                            <br />{t.saltAuto}
                        </div>
                        <div className="text-muted-foreground">
                            <span className="text-muted-foreground font-medium">{t.usage}</span>
                            <br />{t.passwordHashing}
                        </div>
                    </div>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.roundsGuide}</span>
                    </div>
                    <div className="p-4 text-xs text-muted-foreground space-y-1">
                        <div><span className="text-muted-foreground">4-6:</span>{" "}{t.roundsFast}</div>
                        <div><span className="text-muted-foreground">8-10:</span>{" "}{t.roundsMedium}</div>
                        <div><span className="text-muted-foreground">10-12:</span>{" "}{t.recommended}</div>
                        <div><span className="text-muted-foreground">14-16:</span>{" "}{t.roundsSlow}</div>
                    </div>
                </Card>
            </div>

        </div>
    )
}