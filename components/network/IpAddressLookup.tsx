"use client"

import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Status = {
    type: "idle" | "ok" | "error" | "loading"
    msg: string
    meta?: string
}

interface IpInfo {
    ip: string
    hostname?: string
    city?: string
    region?: string
    country?: string
    countryCode?: string
    location?: {
        lat: number
        lng: number
    }
    timezone?: string
    isp?: string
    org?: string
    as?: string
    asname?: string
    postal?: string
    continent?: string
    continentCode?: string
    currency?: string
    currencySymbol?: string
    callingCode?: string
    isMobile?: boolean
    isProxy?: boolean
    isHosting?: boolean
    isTor?: boolean
}

export default function IpAddressLookup() {
    const [ipInput, setIpInput] = useState<string>("")
    const [ipInfo, setIpInfo] = useState<IpInfo | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: "IP adresi girin veya kendi IP'nizi sorgulayın"
    })
    
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [showRaw, setShowRaw] = useState<boolean>(false)
    const [rawData, setRawData] = useState<string>("")
    const isFirstRender = useRef(true)

    // IP sorgula
    const lookupIp = useCallback(async (ip: string) => {
        if (!ip.trim()) {
            setStatus({
                type: "error",
                msg: "Lütfen geçerli bir IP adresi girin"
            })
            return
        }

        // IP formatını kontrol et
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/
        if (!ipRegex.test(ip) && ip !== "me" && ip !== "myip") {
            setStatus({
                type: "error",
                msg: "Geçersiz IP adresi formatı"
            })
            return
        }

        setIsLoading(true)
        setStatus({
            type: "loading",
            msg: "IP bilgileri alınıyor..."
        })

        try {
            // ip-api.com kullan (ücretsiz, rate limit 45/s)
            const url = `http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,mobile,proxy,hosting,query`

            const response = await fetch(url)
            const data = await response.json()
            setRawData(JSON.stringify(data, null, 2))

            if (data.status === "fail") {
                setStatus({
                    type: "error",
                    msg: `${data.message || "IP sorgulanamadı"}`
                })
                setIpInfo(null)
                setIsLoading(false)
                return
            }

            const info: IpInfo = {
                ip: data.query || ip,
                hostname: data.hostname,
                city: data.city,
                region: data.regionName || data.region,
                country: data.country,
                countryCode: data.countryCode,
                location: data.lat && data.lon ? { lat: data.lat, lng: data.lon } : undefined,
                timezone: data.timezone,
                isp: data.isp,
                org: data.org,
                as: data.as,
                asname: data.asname,
                postal: data.zip,
                continent: data.continent,
                continentCode: data.continentCode,
                isMobile: data.mobile,
                isProxy: data.proxy,
                isHosting: data.hosting,
            }

            setIpInfo(info)
            setStatus({
                type: "ok",
                msg: `IP bilgileri başarıyla alındı`,
                meta: `${info.ip} · ${info.country || 'Bilinmiyor'}`
            })
        } catch (error) {
            const err = error as Error
            setStatus({
                type: "error",
                msg: `Sorgu hatası: ${err.message}`
            })
            setIpInfo(null)
        } finally {
            setIsLoading(false)
        }
    }, [])

    // Kendi IP'ni sorgula
    const lookupMyIp = useCallback(async () => {
        setIsLoading(true)
        setStatus({
            type: "loading",
            msg: "IP'niz alınıyor..."
        })

        try {
            const response = await fetch('https://api.ipify.org?format=json')
            const data = await response.json()
            if (data.ip) {
                setIpInput(data.ip)
                lookupIp(data.ip)
            }
        } catch (error) {
            const err = error as Error
            setStatus({
                type: "error",
                msg: `IP alınamadı: ${err.message}`
            })
            setIsLoading(false)
        }
    }, [lookupIp])

    // İlk yükleme - kendi IP'ni göster
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            lookupMyIp()
        }
    }, [lookupMyIp])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = (text: string) => {
        navigator.clipboard.writeText(text).then(() => showToast("Kopyalandı ✓"))
    }

    // Status renkleri
    const getDotColor = () => {
        if (status.type === "ok") return "bg-success"
        if (status.type === "error") return "bg-destructive"
        if (status.type === "loading") return "bg-warning"
        return "bg-foreground/20"
    }

    const getMsgColor = () => {
        if (status.type === "ok") return "text-success"
        if (status.type === "error") return "text-destructive"
        if (status.type === "loading") return "text-warning"
        return "text-muted-foreground"
    }

    // Örnek IP'ler
    const examples = [
        { label: "Google DNS", ip: "8.8.8.8" },
        { label: "Cloudflare DNS", ip: "1.1.1.1" },
        { label: "Google", ip: "142.250.185.46" },
        { label: "GitHub", ip: "140.82.112.3" },
        { label: "Localhost", ip: "127.0.0.1" },
    ]

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.ip}
                        onClick={() => {
                            setIpInput(example.ip)
                            lookupIp(example.ip)
                        }}
                        className="text-[10px]"
                    >
                        {example.label}
                    </Button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-wrap gap-2 items-center">
                <Card className="gap-0 py-0 flex-1 min-w-[150px]">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">IP Adresi</span>
                    </div>
                    <Input
                        type="text"
                        value={ipInput}
                        onChange={(e) => setIpInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && lookupIp(ipInput)}
                        placeholder="192.168.1.1 veya 'me'"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
                <Button variant="default"
                    onClick={() => lookupIp(ipInput)}
                    disabled={isLoading}
                    
                >
                    {isLoading ? "⏳" : "🔍 Sorgula"}
                </Button>
                <Button variant="outline"
                    onClick={lookupMyIp}
                    disabled={isLoading}
                    
                >
                    🖥️ Benim IP
                </Button>
                {ipInfo && (
                    <Button variant={showRaw ? "secondary" : "outline"}
                        onClick={() => setShowRaw(!showRaw)}
                        
                    >
                        {showRaw ? "📊 Formatlı" : "📄 Ham"}
                    </Button>
                )}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Results */}
            {ipInfo && (
                <>
                    {/* Header Card */}
                    <div className="bg-card border border-border rounded-xl p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="text-xs text-muted-foreground">IP Adresi</div>
                                <div className="text-2xl font-mono text-warning">{ipInfo.ip}</div>
                                {ipInfo.hostname && (
                                    <div className="text-xs text-muted-foreground mt-1">{ipInfo.hostname}</div>
                                )}
                            </div>
                            <div className="text-right">
                                <div className="text-xs text-muted-foreground">Konum</div>
                                <div className="text-lg font-medium text-foreground/80">
                                    {ipInfo.country || 'Bilinmiyor'}
                                    {ipInfo.countryCode && ` (${ipInfo.countryCode})`}
                                </div>
                                {ipInfo.city && (
                                    <div className="text-xs text-muted-foreground">{ipInfo.city}, {ipInfo.region}</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">🌍 Konum</div>
                            <div className="mt-2 space-y-1.5 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Ülke</span>
                                    <span className="text-foreground/80">{ipInfo.country || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Ülke Kodu</span>
                                    <span className="text-foreground/80 font-mono">{ipInfo.countryCode || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Şehir</span>
                                    <span className="text-foreground/80">{ipInfo.city || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Bölge</span>
                                    <span className="text-foreground/80">{ipInfo.region || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Posta Kodu</span>
                                    <span className="text-foreground/80 font-mono">{ipInfo.postal || '-'}</span>
                                </div>
                                {ipInfo.location && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Koordinat</span>
                                        <span className="text-foreground/80 font-mono text-xs">
                      {ipInfo.location.lat.toFixed(4)}, {ipInfo.location.lng.toFixed(4)}
                    </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">🔌 Ağ Bilgileri</div>
                            <div className="mt-2 space-y-1.5 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">ISP</span>
                                    <span className="text-foreground/80">{ipInfo.isp || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Organizasyon</span>
                                    <span className="text-foreground/80">{ipInfo.org || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">AS</span>
                                    <span className="text-foreground/80 font-mono text-xs">{ipInfo.as || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">AS Adı</span>
                                    <span className="text-foreground/80">{ipInfo.asname || '-'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Zaman Dilimi</span>
                                    <span className="text-foreground/80">{ipInfo.timezone || '-'}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Status Badges */}
                    <div className="flex flex-wrap gap-2">
                        {ipInfo.isMobile && (
                            <span className="px-3 py-1 rounded-full text-xs bg-success/20 text-success border border-success/30">
                📱 Mobile
              </span>
                        )}
                        {ipInfo.isProxy && (
                            <span className="px-3 py-1 rounded-full text-xs bg-warning/20 text-warning border border-warning/30">
                🛡️ Proxy
              </span>
                        )}
                        {ipInfo.isHosting && (
                            <span className="px-3 py-1 rounded-full text-xs bg-secondary/35 text-primary border border-secondary">
                ☁️ Hosting
              </span>
                        )}
                        {ipInfo.isTor && (
                            <span className="px-3 py-1 rounded-full text-xs bg-destructive/20 text-destructive border border-destructive/30">
                🧅 TOR
              </span>
                        )}
                    </div>

                    {/* Raw Data */}
                    {showRaw && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">Ham Veri</span>
                                <Button variant="outline" size="xs"
                                    onClick={() => copyResult(rawData)}
                                    
                                >
                                    Kopyala
                                </Button>
                            </CardHeader>
                            <div className="p-4 font-mono text-xs text-muted-foreground whitespace-pre-wrap break-all max-h-64 overflow-auto">
                                {rawData}
                            </div>
                        </Card>
                    )}

                    {/* Quick Copy */}
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(ipInfo.ip)}
                            
                        >
                            📋 IP Kopyala
                        </Button>
                        {ipInfo.country && (
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult(ipInfo.country!)}
                                
                            >
                                📋 Ülke Kopyala
                            </Button>
                        )}
                        {ipInfo.city && (
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult(`${ipInfo.city}, ${ipInfo.country}`)}
                                
                            >
                                📋 Konum Kopyala
                            </Button>
                        )}
                        {ipInfo.isp && (
                            <Button variant="outline" size="xs"
                                onClick={() => copyResult(ipInfo.isp!)}
                                
                            >
                                📋 ISP Kopyala
                            </Button>
                        )}
                    </div>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">IP Bilgisi</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🌐 IP Adresi</span>
                        <br />İnternet Protokolü adresi
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📍 Konum</span>
                        <br />Coğrafi konum bilgileri
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🔌 Ağ Bilgileri</span>
                        <br />ISP, AS, organizasyon bilgileri
                    </div>
                </div>
            </Card>

        </div>
    )
}