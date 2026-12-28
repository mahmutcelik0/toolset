"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface ParsedUserAgent {
    raw: string
    browser: {
        name: string
        version: string
        majorVersion: string
        engine: string
        engineVersion: string
    }
    os: {
        name: string
        version: string
        platform: string
    }
    device: {
        type: "desktop" | "mobile" | "tablet" | "bot" | "unknown"
        vendor: string
        model: string
    }
    cpu: {
        architecture: string
    }
    isBot: boolean
    isMobile: boolean
    isDesktop: boolean
    isTablet: boolean
}

const SAMPLE_USER_AGENTS = [
    {
        name: "Chrome (Mac)",
        ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    },
    {
        name: "Firefox (Windows)",
        ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/115.0"
    },
    {
        name: "Safari (iPhone)",
        ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
    },
    {
        name: "Edge (Windows)",
        ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0"
    },
    {
        name: "Chrome (Android)",
        ua: "Mozilla/5.0 (Linux; Android 13; SM-G998B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.210 Mobile Safari/537.36"
    },
    {
        name: "Safari (iPad)",
        ua: "Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1"
    },
    {
        name: "Googlebot",
        ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
    },
]

export default function UserAgentParser({ t }: { t: Dictionary["components"]["api"] }) {
    const [input, setInput] = useState<string>("")
    const [result, setResult] = useState<ParsedUserAgent | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterAUserAgentOr
    })
    
    const [selectedExample, setSelectedExample] = useState<string>("")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    // User Agent parser
    const parseUserAgent = useCallback((ua: string): ParsedUserAgent | null => {
        if (!ua.trim()) {
            return null
        }

        try {
            // Browser tespiti
            let browserName = "Unknown"
            let browserVersion = ""
            let engineName = "Unknown"
            let engineVersion = ""

            // Engine tespiti
            if (ua.includes("AppleWebKit")) {
                engineName = "WebKit"
                const match = ua.match(/AppleWebKit\/(\d+\.\d+)/)
                if (match) engineVersion = match[1]
            } else if (ua.includes("Gecko")) {
                engineName = "Gecko"
                const match = ua.match(/Gecko\/(\d+)/)
                if (match) engineVersion = match[1]
            } else if (ua.includes("Trident")) {
                engineName = "Trident"
                const match = ua.match(/Trident\/(\d+\.\d+)/)
                if (match) engineVersion = match[1]
            } else if (ua.includes("Presto")) {
                engineName = "Presto"
                const match = ua.match(/Presto\/(\d+\.\d+)/)
                if (match) engineVersion = match[1]
            }

            // Browser tespiti
            let browserMatch: RegExpExecArray | null = null

            if (ua.includes("Edg/")) {
                browserName = "Microsoft Edge"
                browserMatch = /Edg\/(\d+\.\d+\.\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
            } else if (ua.includes("OPR/") || ua.includes("Opera")) {
                browserName = "Opera"
                browserMatch = /OPR\/(\d+\.\d+\.\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
            } else if (ua.includes("Chrome/") && !ua.includes("Edg/") && !ua.includes("OPR/")) {
                browserName = "Google Chrome"
                browserMatch = /Chrome\/(\d+\.\d+\.\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
            } else if (ua.includes("Firefox/")) {
                browserName = "Mozilla Firefox"
                browserMatch = /Firefox\/(\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
            } else if (ua.includes("Safari/") && !ua.includes("Chrome/")) {
                browserName = "Apple Safari"
                browserMatch = /Version\/(\d+\.\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
                if (!browserVersion) {
                    browserMatch = /Safari\/(\d+\.\d+)/.exec(ua)
                    if (browserMatch) browserVersion = browserMatch[1]
                }
            } else if (ua.includes("MSIE") || ua.includes("Trident/")) {
                browserName = "Internet Explorer"
                browserMatch = /MSIE (\d+\.\d+)/.exec(ua)
                if (browserMatch) browserVersion = browserMatch[1]
                if (!browserVersion) {
                    browserMatch = /rv:(\d+\.\d+)/.exec(ua)
                    if (browserMatch) browserVersion = browserMatch[1]
                }
            } else if (ua.includes("bot") || ua.includes("crawler") || ua.includes("spider")) {
                browserName = "Bot/Crawler"
                browserVersion = ""
                // Bot ismini bul
                const botMatch = /(Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|facebookexternalhit|Twitterbot)/i.exec(ua)
                if (botMatch) browserName = botMatch[1]
            }

            const majorVersion = browserVersion.split('.')[0] || ""

            // OS tespiti
            let osName = "Unknown"
            let osVersion = ""
            let platform = "Unknown"

            if (ua.includes("Windows NT")) {
                osName = "Windows"
                const match = ua.match(/Windows NT (\d+\.\d+)/)
                if (match) {
                    const versionMap: Record<string, string> = {
                        "10.0": "10/11",
                        "6.3": "8.1",
                        "6.2": "8",
                        "6.1": "7",
                        "6.0": "Vista",
                        "5.2": "XP 64-bit",
                        "5.1": "XP",
                        "5.0": "2000"
                    }
                    osVersion = versionMap[match[1]] || match[1]
                }
                platform = "Win32"
            } else if (/iPhone|iPad|iPod/.test(ua)) {
                // iOS "like Mac OS X" içerir: macOS'tan önce bakılmalı
                osName = "iOS"
                const match = ua.match(/(?:iPhone OS|CPU OS) (\d+(?:[._]\d+)?)/)
                if (match) osVersion = match[1].replace('_', '.')
                platform = "iOS"
            } else if (ua.includes("Android")) {
                // Android "Linux" içerir: Linux'tan önce bakılmalı
                osName = "Android"
                const match = ua.match(/Android (\d+(?:\.\d+)?)/)
                if (match) osVersion = match[1]
                platform = "Android"
            } else if (ua.includes("Mac OS X")) {
                osName = "macOS"
                const match = ua.match(/Mac OS X (\d+[._]\d+)/)
                if (match) {
                    osVersion = match[1].replace('_', '.')
                }
                platform = "MacIntel"
            } else if (ua.includes("Linux")) {
                osName = "Linux"
                osVersion = ""
                platform = "Linux"
            } else if (ua.includes("CrOS")) {
                osName = "Chrome OS"
                osVersion = ""
                platform = "Chrome OS"
            }

            // Device tespiti
            let deviceType: "desktop" | "mobile" | "tablet" | "bot" | "unknown" = "unknown"
            let deviceVendor = ""
            let deviceModel = ""

            if (ua.includes("bot") || ua.includes("crawler") || ua.includes("spider")) {
                deviceType = "bot"
            } else if (ua.includes("iPhone")) {
                deviceType = "mobile"
                deviceVendor = "Apple"
                deviceModel = "iPhone"
            } else if (ua.includes("iPad")) {
                deviceType = "tablet"
                deviceVendor = "Apple"
                deviceModel = "iPad"
            } else if (ua.includes("Android") && ua.includes("Mobile")) {
                deviceType = "mobile"
                deviceVendor = "Android"
                const match = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/)
                if (match) deviceModel = match[1].trim()
            } else if (ua.includes("Android") && !ua.includes("Mobile")) {
                deviceType = "tablet"
                deviceVendor = "Android"
                const match = ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/)
                if (match) deviceModel = match[1].trim()
            } else if (ua.includes("Windows") || ua.includes("Macintosh") || ua.includes("Linux")) {
                deviceType = "desktop"
                if (ua.includes("Macintosh")) deviceVendor = "Apple"
                else if (ua.includes("Windows")) deviceVendor = "Microsoft"
                else deviceVendor = "Generic"
            }

            // CPU tespiti
            let cpuArchitecture = "Unknown"
            if (ua.includes("x86_64") || ua.includes("x64")) {
                cpuArchitecture = "x64"
            } else if (ua.includes("i386") || ua.includes("i686")) {
                cpuArchitecture = "x86"
            } else if (ua.includes("arm") || ua.includes("ARM")) {
                cpuArchitecture = "ARM"
            } else if (ua.includes("aarch64")) {
                cpuArchitecture = "ARM64"
            }

            const isBot = deviceType === "bot"
            const isMobile = deviceType === "mobile"
            const isTablet = deviceType === "tablet"
            const isDesktop = deviceType === "desktop"

            return {
                raw: ua,
                browser: {
                    name: browserName,
                    version: browserVersion,
                    majorVersion,
                    engine: engineName,
                    engineVersion
                },
                os: {
                    name: osName,
                    version: osVersion,
                    platform
                },
                device: {
                    type: deviceType,
                    vendor: deviceVendor,
                    model: deviceModel
                },
                cpu: {
                    architecture: cpuArchitecture
                },
                isBot,
                isMobile,
                isDesktop,
                isTablet
            }
        } catch {
            return null
        }
    }, [])

    // Parse işlemi
    const parse = useCallback((ua: string) => {
        if (!ua.trim()) {
            setResult(null)
            setStatus({
                type: "idle",
                msg: t.enterAUserAgentOr
            })
            return
        }

        const parsed = parseUserAgent(ua)
        if (parsed) {
            setResult(parsed)
            setStatus({
                type: "ok",
                msg: t.userAgentParsed,
                meta: `${parsed.browser.name} · ${parsed.os.name}`
            })
        } else {
            setResult(null)
            setStatus({
                type: "error",
                msg: t.couldNotParseTheUser
            })
        }
    }, [parseUserAgent, t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => parse(val), 300)
    }, [parse])

    // Örnek seç
    const loadExample = useCallback((ua: string, name: string) => {
        setSelectedExample(name)
        setInput(ua)
        parse(ua)
    }, [parse])

    // Mevcut user agent'ı kullan
    const useCurrent = useCallback(() => {
        const currentUA = navigator.userAgent
        setInput(currentUA)
        parse(currentUA)
        setSelectedExample(t.currentBrowser)
    }, [parse, t])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = () => {
        if (!result) {
            showToast(t.noResultToCopy)
            return
        }
        const text = `
User Agent: ${result.raw}

Browser: ${result.browser.name} ${result.browser.version}
Engine: ${result.browser.engine} ${result.browser.engineVersion}
OS: ${result.os.name} ${result.os.version} (${result.os.platform})
Device: ${result.device.type} - ${result.device.vendor} ${result.device.model}
CPU: ${result.cpu.architecture}

Type: ${result.isBot ? 'Bot' : result.isMobile ? 'Mobile' : result.isTablet ? 'Tablet' : 'Desktop'}
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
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

    // Cihaz tipi badge
    const getDeviceBadge = (type: string) => {
        const badges: Record<string, { color: string; icon: string; label: string }> = {
            desktop: { color: "bg-secondary/35 text-primary", icon: "🖥️", label: t.deviceDesktop },
            mobile: { color: "bg-success/20 text-success", icon: "📱", label: t.deviceMobile },
            tablet: { color: "bg-purple-500/20 text-purple-400", icon: "📋", label: t.deviceTablet },
            bot: { color: "bg-gray-500/20 text-gray-400", icon: "🤖", label: "Bot" },
            unknown: { color: "bg-warning/20 text-warning", icon: "❓", label: t.deviceUnknown },
        }
        return badges[type] || badges.unknown
    }

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                <Button variant={selectedExample === "Current Browser" ? "secondary" : "outline"}
                    onClick={useCurrent}
                    className="text-[10px] Current Browser"
                >
                    {t.currentBrowser2}
                </Button>
                {SAMPLE_USER_AGENTS.map((example) => (
                    <Button variant={selectedExample === example.name ? "secondary" : "outline"}
                        key={example.name}
                        onClick={() => loadExample(example.ua, example.name)}
                        className="text-[10px]"
                    >
                        {example.name}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Button variant="default"
                    onClick={() => parse(input)}
                    
                >
                    {t.parse}
                </Button>
                <Button variant="outline"
                    onClick={copyResult}
                    
                >
                    {t.copyResult}
                </Button>
                <Button variant="outline"
                    onClick={() => {
                        setInput("")
                        setResult(null)
                        setSelectedExample("")
                        setStatus({
                            type: "idle",
                            msg: t.enterAUserAgentOr
                        })
                    }}
                    
                >
                    {t.clear}
                </Button>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Input */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.userAgentString}</span>
                    <span className="text-xs text-muted-foreground/80">Mozilla/5.0 ...</span>
                </CardHeader>
                <Textarea
                    value={input}
                    onChange={(e) => onInput(e.target.value)}
                    placeholder={t.enterAUserAgentString}
                    spellCheck={false}
                    className="w-full min-h-20 p-4 font-mono text-sm leading-relaxed resize-none field-sizing-fixed rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                />
            </Card>

            {/* Results */}
            {result && (
                <>
                    {/* Device Badge */}
                    <div className="flex items-center justify-between">
                        <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${getDeviceBadge(result.device.type).color}`}>
                            <span>{getDeviceBadge(result.device.type).icon}</span>
                            <span className="text-xs font-medium">{getDeviceBadge(result.device.type).label}</span>
                        </div>
                        <div className="flex gap-2 text-xs text-muted-foreground/80">
                            {result.isBot && <span>🤖 Bot</span>}
                            {result.isMobile && <span>{t.mobile}</span>}
                            {result.isTablet && <span>{t.tablet}</span>}
                            {result.isDesktop && <span>{t.desktop}</span>}
                        </div>
                    </div>

                    {/* Detail Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Browser */}
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.browser}</span>
                            </div>
                            <div className="p-4 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.name}</span>
                                    <span className="text-foreground font-medium">{result.browser.name === "Unknown" ? t.deviceUnknown : result.browser.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.version}</span>
                                    <span className="text-foreground/70 font-mono">{result.browser.version || "—"}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.majorVersion}</span>
                                    <span className="text-foreground/70 font-mono">{result.browser.majorVersion || "—"}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.engine}</span>
                                    <span className="text-foreground/70 font-mono">
                    {result.browser.engine} {result.browser.engineVersion}
                  </span>
                                </div>
                            </div>
                        </Card>

                        {/* OS */}
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.operatingSystem}</span>
                            </div>
                            <div className="p-4 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.name}</span>
                                    <span className="text-foreground font-medium">{result.os.name === "Unknown" ? t.deviceUnknown : result.os.name}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.version}</span>
                                    <span className="text-foreground/70 font-mono">{result.os.version || "—"}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.platform}</span>
                                    <span className="text-foreground/70 font-mono">{result.os.platform}</span>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Device & CPU */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.device}</span>
                            </div>
                            <div className="p-4 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.type}</span>
                                    <span className="text-foreground font-medium">{getDeviceBadge(result.device.type).label}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.brand}</span>
                                    <span className="text-foreground/70">{result.device.vendor || "—"}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.model}</span>
                                    <span className="text-foreground/70">{result.device.model || "—"}</span>
                                </div>
                            </div>
                        </Card>

                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">⚡ CPU</span>
                            </div>
                            <div className="p-4 space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.architecture}</span>
                                    <span className="text-foreground font-mono">{result.cpu.architecture}</span>
                                </div>
                            </div>
                        </Card>
                    </div>

                    {/* Raw */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.rawUserAgent}</span>
                            <Button variant="outline" size="xs"
                                onClick={() => {
                                    navigator.clipboard.writeText(result.raw).then(() => showToast(t.copied))
                                }}
                                
                            >
                                {t.copy}
                            </Button>
                        </CardHeader>
                        <div className="p-4 font-mono text-xs text-muted-foreground break-all max-h-20 overflow-auto">
                            {result.raw}
                        </div>
                    </Card>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutUserAgents}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🌐 User Agent</span>
                        <br />{t.browserOperatingSystemAndDevice}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.use2}</span>
                        <br />{t.deviceDetectionAnalyticsCompatibilityChecks}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.note}</span>
                        <br />{t.aUserAgentCanBe}
                    </div>
                </div>
            </Card>

        </div>
    )
}