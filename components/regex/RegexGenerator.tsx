"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface GeneratorOption {
    id: string
    label: string
    description: string
    generate: (input: string, options: Record<string, boolean>) => string
}

function findMatches(regex: string, text: string, opts: Record<string, boolean>): string[] {
    if (!regex.trim() || !text.trim()) return []
    try {
        let flags = ""
        if (opts.global) flags += "g"
        if (!opts.caseSensitive) flags += "i"
        if (opts.multiline) flags += "m"
        if (opts.dotAll) flags += "s"
        if (opts.unicode) flags += "u"

        const reg = new RegExp(regex, flags)
        const matchList: string[] = []
        let match: RegExpExecArray | null
        while ((match = reg.exec(text)) !== null) {
            matchList.push(match[0])
            if (match[0] === "") reg.lastIndex++
            if (!flags.includes('g')) break
        }
        return matchList
    } catch {
        return []
    }
}

export default function RegexGenerator({ t }: { t: Dictionary["components"]["regex"] }) {
    const [input, setInput] = useState<string>("")
    const [generatedRegex, setGeneratedRegex] = useState<string>("")
    const [testText, setTestText] = useState<string>("")
    const [selectedGenerator, setSelectedGenerator] = useState<string>("email")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.generatorHint
    })
    
    const [options, setOptions] = useState<Record<string, boolean>>({
        caseSensitive: false,
        global: true,
        multiline: false,
        dotAll: false,
        unicode: false
    })

    // Generator'lar
    const matches = useMemo(() => findMatches(generatedRegex, testText, options), [generatedRegex, testText, options])

    const generators: GeneratorOption[] = [
        {
            id: "email",
            label: t.emailLabel,
            description: t.emailDesc,
            generate: () => {
                return `[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}`
            }
        },
        {
            id: "url",
            label: "URL",
            description: t.urlDesc,
            generate: () => {
                return `(https?:\\/\\/)?([\\da-z.-]+)\\.([a-z.]{2,6})([\\/\\w .-]*)*\\/?`
            }
        },
        {
            id: "phone",
            label: t.phone,
            description: t.phoneDesc,
            generate: () => {
                return `\\+?[0-9]{1,3}?[-. ]?\\(?[0-9]{1,4}\\)?[-. ]?[0-9]{1,4}[-. ]?[0-9]{1,9}`
            }
        },
        {
            id: "date",
            label: t.dateYmd,
            description: t.dateDesc,
            generate: () => {
                return `\\d{4}-\\d{2}-\\d{2}`
            }
        },
        {
            id: "ipv4",
            label: "IPv4",
            description: t.ipv4Desc,
            generate: () => {
                return `\\b\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\b`
            }
        },
        {
            id: "username",
            label: t.username,
            description: t.usernameDesc,
            generate: (input: string, opts: Record<string, boolean>) => {
                const min = opts.minLength || 3
                const max = opts.maxLength || 20
                return `^[a-zA-Z0-9_]{${min},${max}}$`
            }
        },
        {
            id: "password",
            label: t.password,
            description: t.passwordDesc,
            generate: (input: string, opts: Record<string, boolean>) => {
                const min = opts.minLength || 8
                return `^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{${min},}$`
            }
        },
        {
            id: "hex-color",
            label: t.hexColor,
            description: t.hexColorDesc,
            generate: () => {
                return `^#?([a-fA-F0-9]{6}|[a-fA-F0-9]{3})$`
            }
        },
        {
            id: "slug",
            label: "Slug",
            description: t.slugDesc,
            generate: () => {
                return `^[a-z0-9]+(?:-[a-z0-9]+)*$`
            }
        },
        {
            id: "custom",
            label: t.custom,
            description: t.customDesc,
            generate: (input: string) => {
                return input
            }
        }
    ]

    // Regex oluştur
    const generateRegex = useCallback((inputText: string, generatorId: string, opts: Record<string, boolean>) => {
        if (generatorId === "custom") {
            setGeneratedRegex(inputText)
            if (inputText.trim()) {
                setStatus({
                    type: "ok",
                    msg: t.customDone
                })
            } else {
                setStatus({
                    type: "idle",
                    msg: t.enterRegex
                })
            }
            return
        }

        const generator = generators.find(g => g.id === generatorId)
        if (!generator) {
            setStatus({
                type: "error",
                msg: t.badGenerator
            })
            return
        }

        try {
            const regex = generator.generate(inputText, opts)
            setGeneratedRegex(regex)
            setStatus({
                type: "ok",
                msg: format(t.regexCreated, { label: generator.label }),
                meta: `/${regex}/`
            })
        } catch (e) {
            const error = e as Error
            setStatus({
                type: "error",
                msg: `${error.message}`
            })
        }
    }, [generators, t])

    // Input değişikliği
    const onInputChange = useCallback((val: string) => {
        setInput(val)
        generateRegex(val, selectedGenerator, options)
    }, [selectedGenerator, options, generateRegex])

    // Generator değişikliği
    const onGeneratorChange = useCallback((id: string) => {
        setSelectedGenerator(id)
        generateRegex(input, id, options)
    }, [input, options, generateRegex])

    // Option değişikliği
    const onOptionChange = useCallback((key: string, value: boolean) => {
        setOptions(prev => {
            const newOpts = { ...prev, [key]: value }
            generateRegex(input, selectedGenerator, newOpts)
            return newOpts
        })
    }, [input, selectedGenerator, generateRegex])

    // Test metni değişikliği
    const onTestTextChange = useCallback((val: string) => {
        setTestText(val)
    }, [])

    // İlk yükleme
    const isFirstRender = useRef(true)
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            generateRegex("", "email", options)
        }
    }, [generateRegex, options])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyRegex = () => {
        if (!generatedRegex) {
            showToast(t.noRegex)
            return
        }
        navigator.clipboard.writeText(generatedRegex).then(() => showToast(t.copied))
    }

    // Kopyala - Test sonucu
    const copyMatches = () => {
        if (matches.length === 0) {
            showToast(t.noMatchCopy)
            return
        }
        navigator.clipboard.writeText(matches.join('\n')).then(() => showToast(t.copied))
    }

    // Temizle
    const doClear = () => {
        setInput("")
        setGeneratedRegex("")
        setTestText("")
        setStatus({
            type: "idle",
            msg: t.generatorHint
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

    // Flag display
    const getFlags = () => {
        let flags = ""
        if (options.global) flags += "g"
        if (!options.caseSensitive) flags += "i"
        if (options.multiline) flags += "m"
        if (options.dotAll) flags += "s"
        if (options.unicode) flags += "u"
        return flags || "none"
    }

    return (
        <div className="space-y-4">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => {
                        generateRegex(input, selectedGenerator, options)
                    }}
                    
                >
                    {t.generate}
                </Button>
                <Button variant="outline"
                    onClick={copyRegex}
                    
                >
                    {t.copy}
                </Button>
                <Button variant="outline"
                    onClick={doClear}
                    
                >
                    {t.clear}
                </Button>
            </div>

            {/* Generator Select */}
            <div className="flex flex-wrap gap-2">
                {generators.map(gen => (
                    <Button variant={selectedGenerator === gen.id ? "secondary" : "outline"} size="xs"
                        key={gen.id}
                        onClick={() => onGeneratorChange(gen.id)}
                        
                    >
                        {gen.label}
                    </Button>
                ))}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Generated Regex Display */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.generatedRegex}</span>
                    <span className="text-xs text-muted-foreground/80">{t.flagsLabel}{" "}{getFlags()}</span>
                </CardHeader>
                <div className="p-4 font-mono text-sm text-warning break-all">
                    {generatedRegex || t.generatorPlaceholder}
                </div>
            </Card>

            {/* Input */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
          <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
            {selectedGenerator === "custom" ? t.regexPattern : t.textInput}
          </span>
                    <span className="text-xs text-muted-foreground/80">
            {selectedGenerator === "custom" ? t.writeOwn : t.enterToGenerate}
          </span>
                </CardHeader>
                <Input
                    type="text"
                    value={input}
                    onChange={(e) => onInputChange(e.target.value)}
                    placeholder={selectedGenerator === "custom" ? "/[a-z]+/g" : t.enterTextPlaceholder}
                    className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Options */}
            <div className="flex flex-wrap gap-4 p-3 bg-card border border-border rounded-lg">
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={options.global}
                        onCheckedChange={(checked) => onOptionChange("global", checked)}
                        
                    />
                    {t.flagGlobal} (g)
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={!options.caseSensitive}
                        onCheckedChange={(checked) => onOptionChange("caseSensitive", !checked)}
                        
                    />
                    {t.flagIgnoreCase} (i)
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={options.multiline}
                        onCheckedChange={(checked) => onOptionChange("multiline", checked)}
                        
                    />
                    {t.flagMultiline} (m)
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={options.dotAll}
                        onCheckedChange={(checked) => onOptionChange("dotAll", checked)}
                        
                    />
                    {t.flagDotAll} (s)
                </label>
                <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                    <Checkbox
                        
                        checked={options.unicode}
                        onCheckedChange={(checked) => onOptionChange("unicode", checked)}
                        
                    />
                    Unicode (u)
                </label>
            </div>

            {/* Test Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Test Input */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.testText}</span>
                        <span className="text-xs text-muted-foreground/80">{matches.length}{" "}{t.matchWord}</span>
                    </CardHeader>
                    <Textarea
                        value={testText}
                        onChange={(e) => onTestTextChange(e.target.value)}
                        placeholder={t.pasteToTest}
                        spellCheck={false}
                        className="min-h-32 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                {/* Matches */}
                <Card className="gap-0 py-0 flex flex-col">
                    <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.matchesTitle}</span>
                        <div className="flex gap-1">
                            <Button variant="outline" size="xs"
                                onClick={copyMatches}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </CardHeader>
                    <div className="min-h-32 p-4 overflow-auto">
                        {matches.length > 0 ? (
                            <div className="space-y-1">
                                {matches.map((match, i) => (
                                    <div key={i} className="text-sm font-mono text-warning">
                                        #{i + 1}: {match}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-sm text-muted-foreground/80">{t.noMatches}</div>
                        )}
                    </div>
                </Card>
            </div>

        </div>
    )
}