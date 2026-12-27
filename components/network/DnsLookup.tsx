"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Button } from "@/components/ui/button"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

type Status = {
    type: "idle" | "ok" | "error" | "loading"
    msg: string
    meta?: string
}

type RecordType = "A" | "AAAA" | "CNAME" | "MX" | "TXT" | "NS" | "SOA" | "PTR" | "SRV" | "ALL"

interface DnsRecord {
    name: string
    type: string
    ttl: number
    data: string
    priority?: number
}

interface DnsResult {
    domain: string
    records: DnsRecord[]
    queryTime: number
    recordTypes: RecordType[]
    status: string
}

// Component dışına taşınan yardımcı fonksiyonlar
const getRecordTypeName = (type: number): string => {
    const types: Record<number, string> = {
        1: "A",
        2: "NS",
        5: "CNAME",
        6: "SOA",
        12: "PTR",
        15: "MX",
        16: "TXT",
        28: "AAAA",
        33: "SRV",
        255: "ANY"
    }
    return types[type] || `TYPE${type}`
}

const getRecordTypeNumber = (type: RecordType): number => {
    const types: Record<RecordType, number> = {
        A: 1,
        AAAA: 28,
        CNAME: 5,
        MX: 15,
        TXT: 16,
        NS: 2,
        SOA: 6,
        PTR: 12,
        SRV: 33,
        ALL: 255
    }
    return types[type] || 1
}

// DNS sorgusu için API endpoint'i
const DNS_API = "https://dns.google/resolve"

export default function DnsLookup({ t }: { t: Dictionary["components"]["network"] }) {
    const [domain, setDomain] = useState<string>("google.com")
    const [recordType, setRecordType] = useState<RecordType>("A")
    const [result, setResult] = useState<DnsResult | null>(null)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.enterADomainNameAnd
    })
    
    const [isLoading, setIsLoading] = useState<boolean>(false)
    const [rawData, setRawData] = useState<string>("")
    const [showRaw, setShowRaw] = useState<boolean>(false)
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const isFirstRender = useRef(true)

    // DNS sorgusu
    const lookupDns = useCallback(async (domainName: string, type: RecordType) => {
        if (!domainName.trim()) {
            setStatus({
                type: "error",
                msg: t.enterAValidDomainName
            })
            return
        }

        setIsLoading(true)
        setStatus({
            type: "loading",
            msg: format(t.querying, { domain: domainName })
        })

        const startTime = Date.now()

        try {
            // Google DNS tür verilmezse yalnızca A döner: "ALL" için her tür ayrı sorulur
            const types: RecordType[] = type === "ALL" ? ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SOA", "SRV"] : [type]
            const responses = await Promise.all(types.map(async (t) => {
                const response = await fetch(`${DNS_API}?name=${encodeURIComponent(domainName)}&type=${getRecordTypeNumber(t)}`)
                return response.json()
            }))
            const data = type !== "ALL" ? responses[0] : {
                Status: responses[0].Status,
                Answer: responses.flatMap((r, i) => (r.Answer ?? []).filter((a: { type: number }) => a.type === getRecordTypeNumber(types[i]))),
            }
            setRawData(JSON.stringify(data, null, 2))

            const endTime = Date.now()
            const queryTime = endTime - startTime

            if (data.Status === 0) {
                const records: DnsRecord[] = []

                if (data.Answer) {
                    for (const answer of data.Answer) {
                        let recordData = answer.data
                        let priority: number | undefined = undefined

                        if (answer.type === 15) {
                            const parts = answer.data.split(' ')
                            priority = parseInt(parts[0])
                            recordData = parts.slice(1).join(' ')
                        }

                        if (answer.type === 16) {
                            recordData = answer.data.replace(/^"|"$/g, '')
                        }

                        records.push({
                            name: answer.name,
                            type: getRecordTypeName(answer.type),
                            ttl: answer.TTL,
                            data: recordData,
                            priority
                        })
                    }
                }

                if (data.Authority) {
                    for (const auth of data.Authority) {
                        records.push({
                            name: auth.name,
                            type: getRecordTypeName(auth.type),
                            ttl: auth.TTL,
                            data: auth.data
                        })
                    }
                }

                if (data.Additional) {
                    for (const add of data.Additional) {
                        records.push({
                            name: add.name,
                            type: getRecordTypeName(add.type),
                            ttl: add.TTL,
                            data: add.data
                        })
                    }
                }

                const recordTypes: RecordType[] = [...new Set(records.map(r => r.type as RecordType))] as RecordType[]

                setResult({
                    domain: domainName,
                    records,
                    queryTime,
                    recordTypes,
                    status: "success"
                })

                setStatus({
                    type: "ok",
                    msg: format(t.recordsFound, { count: records.length }),
                    meta: `${queryTime}ms · ${recordTypes.join(', ')}`
                })
            } else {
                setResult({
                    domain: domainName,
                    records: [],
                    queryTime,
                    recordTypes: [],
                    status: `error_${data.Status}`
                })

                setStatus({
                    type: "error",
                    msg: format(t.queryFailed, { code: data.Status })
                })
            }
        } catch (error) {
            const err = error as Error
            setStatus({
                type: "error",
                msg: format(t.queryError, { error: err.message })
            })
            setResult(null)
        } finally {
            setIsLoading(false)
        }
    }, [t])

    // Input değişikliği
    const onDomainChange = useCallback((val: string) => {
        setDomain(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => lookupDns(val, recordType), 400)
    }, [recordType, lookupDns])

    // Record type değişikliği
    const onRecordTypeChange = useCallback((type: RecordType) => {
        setRecordType(type)
        if (domain.trim()) {
            lookupDns(domain, type)
        }
    }, [domain, lookupDns])

    // İlk yükleme
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false
            lookupDns("google.com", "A")
        }
    }, [lookupDns])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyResult = (text: string) => {
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Tümünü kopyala
    const copyAll = () => {
        if (!result || result.records.length === 0) {
            showToast(t.noRecordsToCopy)
            return
        }
        const text = result.records.map(r =>
            `${r.name}\t${r.type}\t${r.ttl}\t${r.data}${r.priority ? `\tPriority: ${r.priority}` : ''}`
        ).join('\n')
        navigator.clipboard.writeText(text).then(() => showToast(t.allCopied))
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

    // Record type renkleri
    const getRecordColor = (type: string): string => {
        const colors: Record<string, string> = {
            A: "bg-success/20 text-success border-success/30",
            AAAA: "bg-secondary/35 text-primary border-secondary",
            CNAME: "bg-purple-500/20 text-purple-400 border-purple-500/30",
            MX: "bg-warning/20 text-warning border-warning/30",
            TXT: "bg-pink-500/20 text-pink-400 border-pink-500/30",
            NS: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
            SOA: "bg-orange-500/20 text-orange-400 border-orange-500/30",
            PTR: "bg-secondary/35 text-primary border-secondary",
            SRV: "bg-rose-500/20 text-rose-400 border-rose-500/30",
        }
        return colors[type] || "bg-foreground/10 text-muted-foreground border-border"
    }

    // Örnek domainler
    const examples = [
        { label: "Google", domain: "google.com" },
        { label: "GitHub", domain: "github.com" },
        { label: "Cloudflare", domain: "cloudflare.com" },
        { label: "Amazon", domain: "amazon.com" },
        { label: "Vercel", domain: "vercel.com" },
    ]

    // Record type seçenekleri
    const recordTypes: RecordType[] = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SOA", "PTR", "SRV", "ALL"]

    return (
        <div className="space-y-4">
            {/* Examples */}
            <div className="flex flex-wrap gap-1.5">
                {examples.map((example) => (
                    <Button variant="outline"
                        key={example.domain}
                        onClick={() => {
                            setDomain(example.domain)
                            lookupDns(example.domain, recordType)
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
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.domain}</span>
                    </div>
                    <Input
                        type="text"
                        value={domain}
                        onChange={(e) => onDomainChange(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && lookupDns(domain, recordType)}
                        placeholder="example.com"
                        className="w-full p-4 font-mono text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                    />
                </Card>

                <Card className="gap-0 py-0">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.recordType}</span>
                    </div>
                    <NativeSelect
                        value={recordType}
                        onChange={(e) => onRecordTypeChange(e.target.value as RecordType)}
                        className="min-w-[80px] [&_select]:border-0"
                    >
                        {recordTypes.map((type) => (
                            <NativeSelectOption key={type} value={type}>{type}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Card>

                <Button variant="default"
                    onClick={() => lookupDns(domain, recordType)}
                    disabled={isLoading}
                    
                >
                    {isLoading ? "⏳" : t.query}
                </Button>
                {result && result.records.length > 0 && (
                    <>
                        <Button variant="outline"
                            onClick={copyAll}
                            
                        >
                            {t.copyAll}
                        </Button>
                        <Button variant={showRaw ? "secondary" : "outline"}
                            onClick={() => setShowRaw(!showRaw)}
                            
                        >
                            {showRaw ? t.formatted : t.raw}
                        </Button>
                    </>
                )}
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Results */}
            {result && result.records.length > 0 && (
                <>
                    {/* Summary */}
                    <div className="flex flex-wrap gap-2">
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.domain}</span>
                            <div className="text-lg font-mono text-warning">{result.domain}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.recordCount}</span>
                            <div className="text-lg font-mono text-foreground">{result.records.length}</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl px-4 py-2">
                            <span className="text-xs text-muted-foreground">{t.queryTime}</span>
                            <div className="text-lg font-mono text-success">{result.queryTime}ms</div>
                        </div>
                        <div className="bg-card border border-border rounded-xl px-4 py-2 flex items-center gap-1">
                            <span className="text-xs text-muted-foreground">{t.types}</span>
                            <div className="flex flex-wrap gap-1">
                                {result.recordTypes.map((type) => (
                                    <span key={type} className={`text-xs px-1.5 py-0.5 rounded ${getRecordColor(type)}`}>
                    {type}
                  </span>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Records Table */}
                    <Card className="gap-0 py-0">
                        <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                            <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.dnsRecords}</span>
                            <span className="text-xs text-muted-foreground/80">{result.records.length}{" "}{t.records}</span>
                        </CardHeader>
                        <div className="max-h-96 overflow-auto">
                            <table className="w-full text-xs">
                                <thead className="sticky top-0 bg-card border-b border-border">
                                <tr>
                                    <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.name}</th>
                                    <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.type}</th>
                                    <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">TTL</th>
                                    <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.value}</th>
                                    <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.action}</th>
                                </tr>
                                </thead>
                                <tbody>
                                {result.records.map((record, index) => (
                                    <tr key={index} className="border-b border-border hover:bg-foreground/5">
                                        <td className="px-3 py-2 font-mono text-foreground/70">{record.name}</td>
                                        <td className="px-3 py-2">
                        <span className={`text-xs px-1.5 py-0.5 rounded ${getRecordColor(record.type)}`}>
                          {record.type}
                        </span>
                                        </td>
                                        <td className="px-3 py-2 font-mono text-muted-foreground">{record.ttl}s</td>
                                        <td className="px-3 py-2 font-mono text-muted-foreground break-all max-w-xs">
                                            {record.priority !== undefined && (
                                                <span className="text-warning mr-1">{t.priority}{" "}{record.priority}</span>
                                            )}
                                            {record.data}
                                        </td>
                                        <td className="px-3 py-2">
                                            <Button variant="outline" size="xs"
                                                onClick={() => copyResult(record.data)}
                                                
                                            >
                                                📋
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>

                    {/* Raw Data */}
                    {showRaw && (
                        <Card className="gap-0 py-0">
                            <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                                <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.rawData}</span>
                                <Button variant="outline" size="xs"
                                    onClick={() => copyResult(rawData)}
                                    
                                >
                                    {t.copy}
                                </Button>
                            </CardHeader>
                            <div className="p-4 font-mono text-xs text-muted-foreground whitespace-pre-wrap break-all max-h-64 overflow-auto">
                                {rawData}
                            </div>
                        </Card>
                    )}
                </>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.dnsRecordTypes}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🌐 A / AAAA</span>
                        <br />{t.ipv4Ipv6Addresses}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🔗 CNAME</span>
                        <br />{t.domainAlias}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📧 MX</span>
                        <br />{t.mailServers}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📝 TXT</span>
                        <br />{t.textRecordsSpfDkim}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">🔍 NS</span>
                        <br />{t.nameServers}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-muted-foreground font-medium">📋 SOA</span>
                        <br />{t.startOfAuthority}
                    </div>
                </div>
            </Card>

        </div>
    )
}