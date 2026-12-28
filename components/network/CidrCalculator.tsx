"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { hostRange, netmaskFromCidr } from "@/lib/ip"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface CidrResult {
    network: string
    netmask: string
    wildcard: string
    cidr: number
    networkAddress: string
    broadcastAddress: string
    firstHost: string
    lastHost: string
    totalHosts: number
    usableHosts: number
    binary: {
        ip: string
        netmask: string
        wildcard: string
        network: string
        broadcast: string
    }
    ipRanges: {
        start: string
        end: string
    }
}

export default function CidrCalculator({ t }: { t: Dictionary["components"]["network"] }) {
    const [input, setInput] = useState<string>("192.168.1.0/24")
    const [result, setResult] = useState<CidrResult | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterCidrNotationEG
    })
    
    const [showBinary, setShowBinary] = useState<boolean>(true)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // IP'yi binary'e çevir
    const ipToBinary = (ip: string): string => {
        return ip.split('.').map(octet => {
            return parseInt(octet).toString(2).padStart(8, '0')
        }).join('.')
    }

    // Binary'yi IP'ye çevir
    const binaryToIp = (binary: string): string => {
        return binary.split('.').map(b => {
            return parseInt(b, 2).toString()
        }).join('.')
    }

    // IP'yi sayıya çevir
    const ipToNumber = (ip: string): number => {
        return ip.split('.').reduce((acc, octet, i) => {
            return acc + (parseInt(octet) << (24 - (i * 8)))
        }, 0) >>> 0
    }

    // Sayıyı IP'ye çevir
    const numberToIp = (num: number): string => {
        return [
            (num >>> 24) & 255,
            (num >>> 16) & 255,
            (num >>> 8) & 255,
            num & 255
        ].join('.')
    }

    // CIDR hesapla
    const calculateCidr = useCallback((cidrInput: string): CidrResult | null => {
        const parts = cidrInput.trim().split('/')
        if (parts.length !== 2) {
            return null
        }

        const ip = parts[0]
        const cidr = parseInt(parts[1])

        // Geçerlilik kontrolleri
        const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/
        if (!ipRegex.test(ip) || isNaN(cidr) || cidr < 0 || cidr > 32) {
            return null
        }

        const octets = ip.split('.').map(Number)
        if (octets.some(o => o < 0 || o > 255)) {
            return null
        }

        // Netmask hesapla
        const netmaskNum = netmaskFromCidr(cidr)
        const netmask = numberToIp(netmaskNum)

        // Wildcard mask
        const wildcardNum = ~netmaskNum >>> 0
        const wildcard = numberToIp(wildcardNum)

        // Network address
        const ipNum = ipToNumber(ip)
        const networkNum = ipNum & netmaskNum
        const network = numberToIp(networkNum)

        // Broadcast address
        const broadcastNum = networkNum | wildcardNum
        const broadcast = numberToIp(broadcastNum)

        // First and last host
        const range = hostRange(networkNum >>> 0, cidr)
        const firstHostNum = range.first
        const lastHostNum = range.last
        const firstHost = numberToIp(firstHostNum)
        const lastHost = numberToIp(lastHostNum)

        // Total hosts
        const totalHosts = Math.pow(2, 32 - cidr)
        const usableHosts = range.usable

        // Binary gösterimler
        const binary = {
            ip: ipToBinary(ip),
            netmask: ipToBinary(netmask),
            wildcard: ipToBinary(wildcard),
            network: ipToBinary(network),
            broadcast: ipToBinary(broadcast)
        }

        // IP aralığı
        const ipRanges = {
            start: firstHost,
            end: lastHost
        }

        return {
            network,
            netmask,
            wildcard,
            cidr,
            networkAddress: network,
            broadcastAddress: broadcast,
            firstHost,
            lastHost,
            totalHosts,
            usableHosts,
            binary,
            ipRanges
        }
    }, [])

    // Hesapla
    const calculate = useCallback((value: string) => {
        if (!value.trim()) {
            setResult(null)
            setStatus({
                type: "idle",
                msg: t.enterCidrNotationEG
            })
            return
        }

        const result = calculateCidr(value)
        if (result) {
            setResult(result)
            setStatus({
                type: "ok",
                msg: t.cidrCalculationComplete,
                meta: format(t.usableHostsMeta, { network: result.network, cidr: result.cidr, count: result.usableHosts })
            })
        } else {
            setResult(null)
            setStatus({
                type: "error",
                msg: t.invalidCidrNotationExample192
            })
        }
    }, [calculateCidr, t])

    // Input değişikliği
    const onInput = useCallback((val: string) => {
        setInput(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => calculate(val), 300)
    }, [calculate])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            calculate(input)
        }
    }, [input, calculate])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = (text: string) => {
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Tümünü kopyala
    const copyAll = () => {
        if (!result) return
        const text = [
            `CIDR: ${result.network}/${result.cidr}`,
            `${t.netmask}: ${result.netmask}`,
            `${t.wildcard}: ${result.wildcard}`,
            `${t.networkAddress}: ${result.networkAddress}`,
            `${t.broadcastAddress}: ${result.broadcastAddress}`,
            `${t.firstHost}: ${result.firstHost}`,
            `${t.lastHost}: ${result.lastHost}`,
            `${t.totalHosts}: ${result.totalHosts}`,
            `${t.usableHosts}: ${result.usableHosts}`,
            `${t.ipRange}: ${result.ipRanges.start} - ${result.ipRanges.end}`,
        ].join("\n")
        navigator.clipboard.writeText(text).then(() => showToast(t.allCopied))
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

    // Örnekler
    const examples = [
        { label: "/24", value: "192.168.1.0/24" },
        { label: "/16", value: "10.0.0.0/16" },
        { label: "/8", value: "172.0.0.0/8" },
        { label: "/30", value: "192.168.1.0/30" },
        { label: "/32", value: "192.168.1.1/32" },
        { label: "/28", value: "10.0.0.0/28" },
    ]

    // CIDR bilgileri
    const getCidrInfo = (cidr: number) => {
        const info: Record<number, { label: string; hosts: number; class: string }> = {
            32: { label: t.singleIp, hosts: 1, class: t.single },
            31: { label: t.pointToPoint, hosts: 2, class: "P2P" },
            30: { label: t.smallSubnet, hosts: 4, class: "C" },
            29: { label: t.smallSubnet, hosts: 8, class: "C" },
            28: { label: t.smallSubnet, hosts: 16, class: "C" },
            27: { label: t.subnet, hosts: 32, class: "C" },
            26: { label: t.subnet, hosts: 64, class: "C" },
            25: { label: t.subnet, hosts: 128, class: "C" },
            24: { label: t.classC, hosts: 256, class: "C" },
            23: { label: t.classC2, hosts: 512, class: "B" },
            22: { label: t.classB, hosts: 1024, class: "B" },
            21: { label: t.classB, hosts: 2048, class: "B" },
            20: { label: t.classB2, hosts: 4096, class: "B" },
            19: { label: t.classB2, hosts: 8192, class: "B" },
            18: { label: t.classB2, hosts: 16384, class: "B" },
            17: { label: t.classB2, hosts: 32768, class: "B" },
            16: { label: t.classB2, hosts: 65536, class: "B" },
            15: { label: t.classA, hosts: 131072, class: "A" },
            14: { label: t.classA, hosts: 262144, class: "A" },
            13: { label: t.classA, hosts: 524288, class: "A" },
            12: { label: t.classA2, hosts: 1048576, class: "A" },
            11: { label: t.classA2, hosts: 2097152, class: "A" },
            10: { label: t.classA2, hosts: 4194304, class: "A" },
            9: { label: t.classA2, hosts: 8388608, class: "A" },
            8: { label: t.classA2, hosts: 16777216, class: "A" },
        }
        return info[cidr] || { label: t.custom, hosts: Math.pow(2, 32 - cidr), class: t.custom }
    }

    // CIDR hakkında bilgi
    const cidrInfo = result ? getCidrInfo(result.cidr) : null

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant={input === example.value ? "secondary" : "outline"}
                        key={example.value}
                        onClick={() => {
                            setInput(example.value)
                            calculate(example.value)
                        }}
                        className="text-[10px]"
                    >
                        {example.label}
                    </Button>
                ))}
            </div>

            {/* Input */}
            <div className="flex flex-wrap gap-2">
                <Card className="gap-0 py-0 flex-1 min-w-[150px]">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.cidrNotation}</span>
                    </div>
                    <Input
                        type="text"
                        value={input}
                        onChange={(e) => onInput(e.target.value)}
                        placeholder="192.168.1.0/24"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>
                <Button variant="default"
                    onClick={() => calculate(input)}
                    
                >
                    {t.calculate}
                </Button>
                {result && (
                    <Button variant="outline"
                        onClick={copyAll}
                        
                    >
                        {t.copyAll}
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
            {result && (
                <>
                    {/* CIDR Info Badge */}
                    <div className="flex flex-wrap gap-2">
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">CIDR</span>
                            <div className="text-lg font-mono text-warning">/{result.cidr}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.netmask}</span>
                            <div className="text-lg font-mono text-warning">{result.netmask}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.wildcard}</span>
                            <div className="text-lg font-mono text-warning">{result.wildcard}</div>
                        </div>
                        {cidrInfo && (
                            <div className="bg-card border border-border rounded-xl px-4 py-2">
                                <span className="text-xs text-muted-foreground">{t.class}</span>
                                <div className="text-lg font-mono text-success">{cidrInfo.class}</div>
                            </div>
                        )}
                    </div>

                    {/* Main Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">{t.networkInformation}</div>
                            <div className="mt-2 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.networkAddress2}</span>
                                    <span className="text-foreground/80 font-mono">{result.networkAddress}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.broadcastAddress2}</span>
                                    <span className="text-foreground/80 font-mono">{result.broadcastAddress}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.firstHost2}</span>
                                    <span className="text-foreground/80 font-mono">{result.firstHost}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.lastHost2}</span>
                                    <span className="text-foreground/80 font-mono">{result.lastHost}</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">{t.hostInformation}</div>
                            <div className="mt-2 space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.totalHosts2}</span>
                                    <span className="text-foreground/80 font-mono">{result.totalHosts.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.usableHosts2}</span>
                                    <span className="text-success font-mono">{result.usableHosts.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.ipRange2}</span>
                                    <span className="text-foreground/80 font-mono text-xs">
                    {result.ipRanges.start} — {result.ipRanges.end}
                  </span>
                                </div>
                                {cidrInfo && (
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">{t.description}</span>
                                        <span className="text-muted-foreground text-xs">{cidrInfo.label}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Binary Display */}
                    <Button variant="ghost" size="xs"
                        onClick={() => setShowBinary(!showBinary)}
                        
                    >
                        {showBinary ? t.hideBinary : t.showBinary}
                    </Button>

                    {showBinary && (
                        <Card className="gap-0 py-0">
                            <div className="px-3 py-2 bg-muted border-b border-border">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.binaryRepresentation}</span>
                            </div>
                            <div className="p-4 space-y-2 font-mono text-xs">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">IP</span>
                                    <span className="text-warning">{result.binary.ip}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.netmask}</span>
                                    <span className="text-warning">{result.binary.netmask}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.wildcard}</span>
                                    <span className="text-warning">{result.binary.wildcard}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.network}</span>
                                    <span className="text-warning">{result.binary.network}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.broadcast}</span>
                                    <span className="text-warning">{result.binary.broadcast}</span>
                                </div>
                            </div>
                        </Card>
                    )}

                    {/* Quick Copy */}
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(`${result.network}/${result.cidr}`)}
                            
                        >
                            📋 CIDR
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.netmask)}
                            
                        >
                            📋 {t.netmaskLabel}
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.firstHost)}
                            
                        >
                            {t.firstHost3}
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.lastHost)}
                            
                        >
                            {t.lastHost3}
                        </Button>
                        <Button variant="outline" size="xs"
                            onClick={() => copyResult(result.ipRanges.start + '-' + result.ipRanges.end)}
                            
                        >
                            {t.ipRange3}
                        </Button>
                    </div>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutCidr}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 CIDR</span>
                        <br />Classless Inter-Domain Routing
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.notation}</span>
                        <br />{t.ipAddressPrefixLength}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📊 {t.prefixLabel}</span>
                        <br />{t.numberOfBitsThatIdentify}
                    </div>
                </div>
            </Card>

        </div>
    )
}