"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { hostRange, isContiguousMask, netmaskFromCidr } from "@/lib/ip"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Checkbox } from "@/components/ui/checkbox"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

type SubnetMode = "cidr" | "netmask" | "hosts"

interface SubnetResult {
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
    subnetCount: number
    subnetBits: number
    hostBits: number
    binary: {
        ip: string
        netmask: string
        network: string
        broadcast: string
    }
    ipRanges: {
        start: string
        end: string
    }
    subnets: {
        network: string
        broadcast: string
        firstHost: string
        lastHost: string
        hosts: number
    }[]
}

export default function SubnetCalculator({ t }: { t: Dictionary["components"]["network"] }) {
    const [inputIp, setInputIp] = useState<string>("192.168.1.0")
    const [inputValue, setInputValue] = useState<string>("24")
    const [mode, setMode] = useState<SubnetMode>("cidr")
    const [result, setResult] = useState<SubnetResult | null>(null)
    const [subnetCount, setSubnetCount] = useState<number>(4)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterAnIpAddressAnd
    })
    
    const [showBinary, setShowBinary] = useState<boolean>(false)
    const [showSubnets, setShowSubnets] = useState<boolean>(true)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // Yardımcı fonksiyonlar
    const ipToNumber = (ip: string): number => {
        return ip.split('.').reduce((acc, octet, i) => {
            return acc + (parseInt(octet) << (24 - (i * 8)))
        }, 0) >>> 0
    }

    const numberToIp = (num: number): string => {
        return [
            (num >>> 24) & 255,
            (num >>> 16) & 255,
            (num >>> 8) & 255,
            num & 255
        ].join('.')
    }

    const ipToBinary = (ip: string): string => {
        return ip.split('.').map(octet => {
            return parseInt(octet).toString(2).padStart(8, '0')
        }).join('.')
    }

    const isValidIp = (ip: string): boolean => {
        const regex = /^(\d{1,3}\.){3}\d{1,3}$/
        if (!regex.test(ip)) return false
        const octets = ip.split('.').map(Number)
        return octets.every(o => o >= 0 && o <= 255)
    }

    // Subnet hesapla
    const calculateSubnet = useCallback(() => {
        if (!isValidIp(inputIp)) {
            setStatus({
                type: "error",
                msg: t.invalidIpAddress
            })
            return
        }

        let cidr = 0
        let netmask = ""

        if (mode === "cidr") {
            cidr = parseInt(inputValue)
            if (isNaN(cidr) || cidr < 0 || cidr > 32) {
                setStatus({
                    type: "error",
                    msg: t.theCidrValueMustBe
                })
                return
            }
        } else if (mode === "netmask") {
            if (!isValidIp(inputValue)) {
                setStatus({
                    type: "error",
                    msg: t.invalidNetmaskFormat
                })
                return
            }
            netmask = inputValue
            const netmaskNum = ipToNumber(netmask)
            cidr = 0
            for (let i = 31; i >= 0; i--) {
                if ((netmaskNum >> i) & 1) cidr++
                else break
            }
            if (!isContiguousMask(netmaskNum)) {
                setStatus({
                    type: "error",
                    msg: t.invalidNetmask1sAnd0s
                })
                return
            }
        } else if (mode === "hosts") {
            const hosts = parseInt(inputValue)
            if (isNaN(hosts) || hosts < 1) {
                setStatus({
                    type: "error",
                    msg: t.enterAValidHostCount
                })
                return
            }
            // Host sayısına göre CIDR hesapla
            const neededHosts = hosts + 2 // Network + Broadcast
            let bits = 0
            while (Math.pow(2, bits) < neededHosts) bits++
            cidr = 32 - bits
            if (cidr < 0 || cidr > 32) {
                setStatus({
                    type: "error",
                    msg: t.tooManyHostsRequested
                })
                return
            }
        }

        // Netmask hesapla
        const netmaskNum = netmaskFromCidr(cidr)
        netmask = numberToIp(netmaskNum)

        // Wildcard
        const wildcardNum = ~netmaskNum >>> 0
        const wildcard = numberToIp(wildcardNum)

        // Network address
        const ipNum = ipToNumber(inputIp)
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

        const totalHosts = Math.pow(2, 32 - cidr)
        const usableHosts = range.usable

        // Subnet bits
        const subnetBits = 32 - cidr
        const hostBits = 32 - cidr

        // Binary gösterimler
        const binary = {
            ip: ipToBinary(inputIp),
            netmask: ipToBinary(netmask),
            network: ipToBinary(network),
            broadcast: ipToBinary(broadcast)
        }

        // Alt ağları hesapla
        const subnets: SubnetResult["subnets"] = []
        // Alt ağlar 2'nin katı olmak zorunda: istenen sayı yukarı yuvarlanır
        const splitCount = subnetCount > 1 ? 2 ** Math.ceil(Math.log2(subnetCount)) : 1
        if (splitCount > 1 && splitCount <= Math.min(totalHosts, 1024)) {
            const step = totalHosts / splitCount
            for (let i = 0; i < splitCount; i++) {
                const startNum = (networkNum >>> 0) + i * step
                const endNum = startNum + step - 1
                const subNetwork = numberToIp(startNum)
                const subBroadcast = numberToIp(endNum)
                const sub = hostRange(startNum, 32 - Math.log2(step))
                const subFirstHost = numberToIp(sub.first)
                const subLastHost = numberToIp(sub.last)
                subnets.push({
                    network: subNetwork,
                    broadcast: subBroadcast,
                    firstHost: subFirstHost,
                    lastHost: subLastHost,
                    hosts: step
                })
            }
        }

        setResult({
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
            subnetCount: splitCount,
            subnetBits,
            hostBits,
            binary,
            ipRanges: {
                start: firstHost,
                end: lastHost
            },
            subnets
        })

        setStatus({
            type: "ok",
            msg: t.subnetCalculationComplete,
            meta: format(t.usableHostsMeta, { network, cidr, count: usableHosts })
        })
    }, [inputIp, inputValue, mode, subnetCount, t])

    // Input değişikliği
    const onInput = useCallback(() => {
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => calculateSubnet(), 300)
    }, [calculateSubnet])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            calculateSubnet()
        }
    }, [calculateSubnet])

    // Zamanlayıcı, seçenek güncellendikten sonraki fonksiyonu çağırmalı
    const latestCalculateSubnet = useRef(calculateSubnet)
    useEffect(() => {
        latestCalculateSubnet.current = calculateSubnet
    })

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
            `Subnet: ${result.network}/${result.cidr}`,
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
        { label: t.classC, ip: "192.168.1.0", value: "24", mode: "cidr" as SubnetMode },
        { label: t.classB2, ip: "172.16.0.0", value: "16", mode: "cidr" as SubnetMode },
        { label: t.classA2, ip: "10.0.0.0", value: "8", mode: "cidr" as SubnetMode },
        { label: "/30", ip: "192.168.1.0", value: "30", mode: "cidr" as SubnetMode },
        { label: t.netmask, ip: "192.168.1.0", value: "255.255.255.0", mode: "netmask" as SubnetMode },
    ]

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.label}
                        onClick={() => {
                            setInputIp(example.ip)
                            setInputValue(example.value)
                            setMode(example.mode)
                            setTimeout(() => latestCalculateSubnet.current(), 50)
                        }}
                        className="text-[10px]"
                    >
                        {example.label}
                    </Button>
                ))}
            </div>

            {/* Input */}
            <div className="flex flex-wrap gap-2">
                <Card className="gap-0 py-0 flex-1 min-w-[120px]">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.ipAddress}</span>
                    </div>
                    <Input
                        type="text"
                        value={inputIp}
                        onChange={(e) => { setInputIp(e.target.value); onInput() }}
                        placeholder="192.168.1.0"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0 flex-1 min-w-[100px]">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">
              {mode === "cidr" ? "CIDR" : mode === "netmask" ? t.netmask : t.hostCount}
            </span>
                    </div>
                    <Input
                        type="text"
                        value={inputValue}
                        onChange={(e) => { setInputValue(e.target.value); onInput() }}
                        placeholder={mode === "cidr" ? "24" : mode === "netmask" ? "255.255.255.0" : "254"}
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.mode}</span>
                    </div>
                    <NativeSelect
                        value={mode}
                        onChange={(e) => {
                            setMode(e.target.value as SubnetMode)
                            setTimeout(() => latestCalculateSubnet.current(), 50)
                        }}
                        className="min-w-[100px] [&_select]:border-0"
                    >
                        <NativeSelectOption value="cidr">CIDR</NativeSelectOption>
                        <NativeSelectOption value="netmask">{t.netmask}</NativeSelectOption>
                        <NativeSelectOption value="hosts">{t.hostLabel}</NativeSelectOption>
                    </NativeSelect>
                </Card>

                <Button variant="default"
                    onClick={calculateSubnet}
                    
                >
                    {t.calculate}
                </Button>
            </div>

            {/* Subnet Count */}
            {result && (
                <div className="flex items-center gap-4 p-3 bg-card border border-border rounded-lg">
                    <span className="text-xs text-muted-foreground">{t.numberOfSubnets}</span>
                    <NativeSelect
                        value={subnetCount}
                        onChange={(e) => {
                            setSubnetCount(parseInt(e.target.value))
                            setTimeout(() => latestCalculateSubnet.current(), 50)
                        }}
                        
                    >
                        {[2, 4, 8, 16, 32, 64, 128, 256].map((num) => (
                            <NativeSelectOption key={num} value={num}>{num}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer ml-auto">
                        <Checkbox
                            
                            checked={showSubnets}
                            onCheckedChange={(checked) => setShowSubnets(checked)}
                            
                        />
                        {t.showSubnets}
                    </label>
                    <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                        <Checkbox
                            
                            checked={showBinary}
                            onCheckedChange={(checked) => setShowBinary(checked)}
                            
                        />
                        {t.showBinary2}
                    </label>
                </div>
            )}

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Results */}
            {result && (
                <>
                    {/* Info Badges */}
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
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.usableHosts3}</span>
                            <div className="text-lg font-mono text-success">{result.usableHosts.toLocaleString()}</div>
                        </div>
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
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.ipRange2}</span>
                                    <span className="text-foreground/80 font-mono text-xs">
                    {result.ipRanges.start} — {result.ipRanges.end}
                  </span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-card border border-border rounded-xl p-4">
                            <div className="text-xs text-muted-foreground uppercase tracking-wider">{t.hostBitInformation}</div>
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
                                    <span className="text-muted-foreground">{t.subnetBits}</span>
                                    <span className="text-foreground/80 font-mono">{result.subnetBits}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.hostBits}</span>
                                    <span className="text-foreground/80 font-mono">{result.hostBits}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">{t.numberOfSubnets2}</span>
                                    <span className="text-foreground/80 font-mono">{result.subnetCount}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Binary */}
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

                    {/* Subnets */}
                    {showSubnets && result.subnets.length > 0 && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.subnets}</span>
                                <span className="text-xs text-muted-foreground/80">{result.subnets.length}{" "}{t.subnets2}</span>
                            </CardHeader>
                            <div className="max-h-64 overflow-auto">
                                <table className="w-full text-xs">
                                    <thead className="sticky top-0 bg-card border-b border-border">
                                    <tr>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">#</th>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.networkAddress2}</th>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.firstHost2}</th>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.lastHost2}</th>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.broadcast}</th>
                                        <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.hostLabel}</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {result.subnets.map((subnet, index) => (
                                        <tr key={index} className="border-b border-border hover:bg-foreground/5">
                                            <td className="px-3 py-2 text-muted-foreground">{index + 1}</td>
                                            <td className="px-3 py-2 font-mono text-warning">{subnet.network}</td>
                                            <td className="px-3 py-2 font-mono text-foreground/70">{subnet.firstHost}</td>
                                            <td className="px-3 py-2 font-mono text-foreground/70">{subnet.lastHost}</td>
                                            <td className="px-3 py-2 font-mono text-muted-foreground">{subnet.broadcast}</td>
                                            <td className="px-3 py-2 font-mono text-success">{subnet.hosts}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                </table>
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
                        <Button variant="secondary" size="xs"
                            onClick={copyAll}
                            
                        >
                            {t.copyAll2}
                        </Button>
                    </div>
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.aboutSubnetting}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 {t.subnetLabel}</span>
                        <br />{t.subnetCalculations}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.inputModes}</span>
                        <br />{t.cidrNetmaskOrHostCount}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">{t.output}</span>
                        <br />{t.networkBroadcastHostRangeSubnets}
                    </div>
                </div>
            </Card>

        </div>
    )
}