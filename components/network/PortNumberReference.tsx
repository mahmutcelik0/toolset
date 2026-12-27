"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Card, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface PortInfo {
    number: number
    name: string
    protocol: "TCP" | "UDP" | "Both" | "SCTP"
    category: "well-known" | "registered" | "dynamic"
    description: string
    usage: string[]
    alternatives?: string[]
    isSecure?: boolean
    isCommon?: boolean
}

// Port Veritabanı (tam liste)
const getPortData = (t: Dictionary["components"]["network"]): PortInfo[] => [
    // Well-known ports (0-1023)
    {
        number: 20,
        name: "FTP Data",
        protocol: "Both",
        category: "well-known",
        description: t.fileTransferProtocolDataTransfer,
        usage: [t.ftpFileTransfers, t.bulkDataTransfer],
        isCommon: true
    },
    {
        number: 21,
        name: "FTP Control",
        protocol: "Both",
        category: "well-known",
        description: t.fileTransferProtocolCommandControl,
        usage: [t.ftpCommands, t.authentication],
        isCommon: true
    },
    {
        number: 22,
        name: "SSH",
        protocol: "Both",
        category: "well-known",
        description: t.secureShellRemoteCommandLine,
        usage: [t.remoteServerAccess, t.secureFileTransferSftp, t.portForwarding],
        isSecure: true,
        isCommon: true
    },
    {
        number: 23,
        name: "Telnet",
        protocol: "Both",
        category: "well-known",
        description: t.unencryptedRemoteTerminalAccess,
        usage: [t.legacyRemoteAccess, t.deviceConfiguration],
        isCommon: true
    },
    {
        number: 25,
        name: "SMTP",
        protocol: "Both",
        category: "well-known",
        description: t.simpleMailTransferProtocol,
        usage: [t.emailSending, t.mailRelay],
        isCommon: true
    },
    {
        number: 53,
        name: "DNS",
        protocol: "Both",
        category: "well-known",
        description: t.domainNameSystem,
        usage: [t.domainResolution, t.dnsQueries],
        isCommon: true
    },
    {
        number: 80,
        name: "HTTP",
        protocol: "Both",
        category: "well-known",
        description: t.hypertextTransferProtocol,
        usage: [t.webBrowsing, t.restApis, t.webServices],
        isCommon: true
    },
    {
        number: 110,
        name: "POP3",
        protocol: "Both",
        category: "well-known",
        description: t.postOfficeProtocolV3,
        usage: [t.emailRetrieval],
        isCommon: true
    },
    {
        number: 123,
        name: "NTP",
        protocol: "UDP",
        category: "well-known",
        description: t.networkTimeProtocol,
        usage: [t.timeSynchronization],
        isCommon: true
    },
    {
        number: 143,
        name: "IMAP",
        protocol: "Both",
        category: "well-known",
        description: t.internetMessageAccessProtocol,
        usage: [t.emailManagement],
        isCommon: true
    },
    {
        number: 161,
        name: "SNMP",
        protocol: "UDP",
        category: "well-known",
        description: t.simpleNetworkManagementProtocol,
        usage: [t.networkMonitoring],
        isCommon: true
    },
    {
        number: 194,
        name: "IRC",
        protocol: "Both",
        category: "well-known",
        description: t.internetRelayChat,
        usage: [t.chatCommunication],
        isCommon: true
    },
    {
        number: 443,
        name: "HTTPS",
        protocol: "Both",
        category: "well-known",
        description: t.httpSecureTlsSsl,
        usage: [t.secureWebBrowsing, t.secureApis, t.eCommerce],
        isSecure: true,
        isCommon: true
    },
    {
        number: 445,
        name: "SMB",
        protocol: "Both",
        category: "well-known",
        description: t.serverMessageBlock,
        usage: [t.fileSharing, t.networkPrinting],
        isCommon: true
    },
    {
        number: 465,
        name: "SMTPS",
        protocol: "Both",
        category: "well-known",
        description: t.smtpOverSslTls,
        usage: [t.secureEmailSending],
        isSecure: true
    },
    {
        number: 514,
        name: "Syslog",
        protocol: "UDP",
        category: "well-known",
        description: t.systemLogging,
        usage: [t.logAggregation],
        isCommon: true
    },
    {
        number: 587,
        name: "SMTP Submission",
        protocol: "Both",
        category: "well-known",
        description: t.smtpWithAuthentication,
        usage: [t.emailSubmission, t.authenticatedSmtp]
    },
    {
        number: 636,
        name: "LDAPS",
        protocol: "Both",
        category: "well-known",
        description: t.ldapOverSslTls,
        usage: [t.secureDirectoryServices],
        isSecure: true
    },
    {
        number: 993,
        name: "IMAPS",
        protocol: "Both",
        category: "well-known",
        description: t.imapOverSslTls,
        usage: [t.secureEmailManagement],
        isSecure: true
    },
    {
        number: 995,
        name: "POP3S",
        protocol: "Both",
        category: "well-known",
        description: t.pop3OverSslTls,
        usage: [t.secureEmailRetrieval],
        isSecure: true
    },

    // Registered ports (1024-49151)
    {
        number: 1080,
        name: "SOCKS Proxy",
        protocol: "Both",
        category: "registered",
        description: t.socksProtocolProxy,
        usage: [t.proxyServers, t.bypassFirewalls]
    },
    {
        number: 1433,
        name: "MSSQL",
        protocol: "Both",
        category: "registered",
        description: "Microsoft SQL Server",
        usage: [t.databaseConnections],
        isCommon: true
    },
    {
        number: 1521,
        name: "Oracle DB",
        protocol: "Both",
        category: "registered",
        description: t.oracleDatabaseListener,
        usage: [t.oracleDatabaseConnections]
    },
    {
        number: 1701,
        name: "L2TP",
        protocol: "UDP",
        category: "registered",
        description: t.layer2TunnelingProtocol,
        usage: [t.vpnConnections]
    },
    {
        number: 1723,
        name: "PPTP",
        protocol: "Both",
        category: "registered",
        description: t.pointToPointTunnelingProtocol,
        usage: [t.vpnConnections]
    },
    {
        number: 1812,
        name: "RADIUS Auth",
        protocol: "UDP",
        category: "registered",
        description: t.radiusAuthentication,
        usage: [t.networkAuthentication]
    },
    {
        number: 1813,
        name: "RADIUS Acct",
        protocol: "UDP",
        category: "registered",
        description: t.radiusAccounting,
        usage: [t.networkAccounting]
    },
    {
        number: 2049,
        name: "NFS",
        protocol: "Both",
        category: "registered",
        description: t.networkFileSystem,
        usage: [t.fileSharingOnUnix],
        isCommon: true
    },
    {
        number: 2083,
        name: "cPanel HTTPS",
        protocol: "Both",
        category: "registered",
        description: t.cpanelWebHostingManagement,
        usage: [t.webHostingControlPanel]
    },
    {
        number: 2086,
        name: "cPanel HTTP",
        protocol: "Both",
        category: "registered",
        description: t.cpanelWebHostingManagement,
        usage: [t.webHostingControlPanel]
    },
    {
        number: 2087,
        name: "WHM HTTPS",
        protocol: "Both",
        category: "registered",
        description: t.webHostManagerSecure,
        usage: [t.webHostingManagement]
    },
    {
        number: 3306,
        name: "MySQL",
        protocol: "Both",
        category: "registered",
        description: t.mysqlDatabase,
        usage: [t.databaseConnections],
        isCommon: true
    },
    {
        number: 3389,
        name: "RDP",
        protocol: "Both",
        category: "registered",
        description: t.remoteDesktopProtocol,
        usage: [t.windowsRemoteDesktop],
        isCommon: true
    },
    {
        number: 3478,
        name: "STUN",
        protocol: "Both",
        category: "registered",
        description: t.sessionTraversalUtilitiesForNat,
        usage: ["VoIP", t.videoCalls, t.natTraversal]
    },
    {
        number: 3479,
        name: "STUN/TURN",
        protocol: "Both",
        category: "registered",
        description: t.turnOverTcpSsl,
        usage: ["WebRTC", "VoIP"]
    },
    {
        number: 3480,
        name: "STUN/TURN",
        protocol: "Both",
        category: "registered",
        description: t.turnOverUdp,
        usage: ["WebRTC", "VoIP"]
    },
    {
        number: 3542,
        name: "SIP-TLS",
        protocol: "Both",
        category: "registered",
        description: t.sipOverTls,
        usage: [t.secureVoip],
        isSecure: true
    },
    {
        number: 3689,
        name: "DAAP",
        protocol: "Both",
        category: "registered",
        description: t.digitalAudioAccessProtocol,
        usage: [t.itunesSharing]
    },
    {
        number: 3702,
        name: "WS-Discovery",
        protocol: "UDP",
        category: "registered",
        description: t.webServicesDynamicDiscovery,
        usage: [t.networkDeviceDiscovery]
    },
    {
        number: 4369,
        name: "Erlang Port Mapper",
        protocol: "Both",
        category: "registered",
        description: t.erlangPortMapperDaemon,
        usage: [t.erlangNodes, "RabbitMQ"]
    },
    {
        number: 4500,
        name: "IPsec NAT-T",
        protocol: "UDP",
        category: "registered",
        description: t.ipsecNatTraversal,
        usage: [t.vpnConnections]
    },
    {
        number: 5000,
        name: "UPnP",
        protocol: "Both",
        category: "registered",
        description: t.universalPlugAndPlay,
        usage: [t.deviceDiscovery]
    },
    {
        number: 5001,
        name: "UPnP Secure",
        protocol: "Both",
        category: "registered",
        description: t.universalPlugAndPlaySecure,
        usage: [t.secureDeviceDiscovery]
    },
    {
        number: 5222,
        name: "XMPP",
        protocol: "Both",
        category: "registered",
        description: t.extensibleMessagingAndPresenceProtocol,
        usage: ["Chat/IM"],
        isCommon: true
    },
    {
        number: 5223,
        name: "XMPP Secure",
        protocol: "Both",
        category: "registered",
        description: t.xmppOverSslTls,
        usage: [t.secureChat],
        isSecure: true
    },
    {
        number: 5432,
        name: "PostgreSQL",
        protocol: "Both",
        category: "registered",
        description: t.postgresqlDatabase,
        usage: [t.databaseConnections],
        isCommon: true
    },
    {
        number: 5672,
        name: "AMQP",
        protocol: "Both",
        category: "registered",
        description: t.advancedMessageQueuingProtocol,
        usage: [t.messageQueues, "RabbitMQ"]
    },
    {
        number: 5900,
        name: "VNC",
        protocol: "Both",
        category: "registered",
        description: t.virtualNetworkComputing,
        usage: [t.remoteDesktop],
        isCommon: true
    },
    {
        number: 5938,
        name: "TeamViewer",
        protocol: "Both",
        category: "registered",
        description: t.teamviewerRemoteControl,
        usage: [t.remoteDesktop]
    },
    {
        number: 6379,
        name: "Redis",
        protocol: "Both",
        category: "registered",
        description: t.redisDatabase,
        usage: [t.cacheServer, t.queue],
        isCommon: true
    },
    {
        number: 7070,
        name: "RTSP",
        protocol: "Both",
        category: "registered",
        description: t.realTimeStreamingProtocol,
        usage: [t.mediaStreaming],
        isCommon: true
    },
    {
        number: 8080,
        name: "HTTP Proxy",
        protocol: "Both",
        category: "registered",
        description: t.httpAlternateProxyWebServers,
        usage: [t.webProxies, t.devServers],
        isCommon: true
    },
    {
        number: 8086,
        name: "InfluxDB",
        protocol: "Both",
        category: "registered",
        description: t.influxdbHttpApi,
        usage: [t.timeSeriesDatabase]
    },
    {
        number: 8088,
        name: "Cassandra",
        protocol: "Both",
        category: "registered",
        description: "Apache Cassandra",
        usage: [t.nosqlDatabase]
    },
    {
        number: 8140,
        name: "Puppet",
        protocol: "Both",
        category: "registered",
        description: t.puppetConfigurationManagement,
        usage: [t.configurationManagement]
    },
    {
        number: 8443,
        name: "HTTPS Alt",
        protocol: "Both",
        category: "registered",
        description: t.httpsAlternateSecureWebServers,
        usage: [t.secureWebServers, t.adminPanels],
        isSecure: true,
        isCommon: true
    },
    {
        number: 9000,
        name: "SonarQube",
        protocol: "Both",
        category: "registered",
        description: t.sonarqubeServer,
        usage: [t.codeQualityAnalysis]
    },
    {
        number: 9042,
        name: "Cassandra Native",
        protocol: "Both",
        category: "registered",
        description: t.apacheCassandraNativeProtocol,
        usage: [t.nosqlDatabase]
    },
    {
        number: 9092,
        name: "Kafka",
        protocol: "Both",
        category: "registered",
        description: "Apache Kafka",
        usage: [t.messageStreaming],
        isCommon: true
    },
    {
        number: 9200,
        name: "Elasticsearch",
        protocol: "Both",
        category: "registered",
        description: t.elasticsearchHttpApi,
        usage: [t.searchEngine, t.analytics],
        isCommon: true
    },
    {
        number: 9300,
        name: "Elasticsearch Transport",
        protocol: "Both",
        category: "registered",
        description: t.elasticsearchTransportProtocol,
        usage: [t.nodeCommunication]
    },
    {
        number: 9418,
        name: "Git",
        protocol: "Both",
        category: "registered",
        description: t.gitProtocol,
        usage: [t.gitRepositories],
        isCommon: true
    },
    {
        number: 9999,
        name: "Jupyter Notebook",
        protocol: "Both",
        category: "registered",
        description: t.jupyterNotebookServer,
        usage: [t.dataScience, t.pythonNotebooks]
    },
    {
        number: 10000,
        name: "Webmin",
        protocol: "Both",
        category: "registered",
        description: t.webminAdministration,
        usage: [t.serverManagement]
    },
    {
        number: 11211,
        name: "Memcached",
        protocol: "Both",
        category: "registered",
        description: t.memcachedCache,
        usage: [t.cacheServer],
        isCommon: true
    },
    {
        number: 15672,
        name: "RabbitMQ Management",
        protocol: "Both",
        category: "registered",
        description: t.rabbitmqManagementUi,
        usage: [t.messageQueueManagement]
    },
    {
        number: 27017,
        name: "MongoDB",
        protocol: "Both",
        category: "registered",
        description: t.mongodbDatabase,
        usage: [t.nosqlDatabase],
        isCommon: true
    },
    {
        number: 28015,
        name: "RethinkDB",
        protocol: "Both",
        category: "registered",
        description: "RethinkDB",
        usage: [t.nosqlDatabase]
    },

    // Dynamic/Private ports (49152-65535)
    {
        number: 49152,
        name: "Dynamic",
        protocol: "Both",
        category: "dynamic",
        description: t.dynamicPrivatePortRangeStart,
        usage: [t.ephemeralPorts, t.clientConnections]
    },
]

// Port kategorileri
const getCategories = (t: Dictionary["components"]["network"]) => [
    { value: "all", label: t.all },
    { value: "well-known", label: "Well-Known (0-1023)" },
    { value: "registered", label: "Registered (1024-49151)" },
    { value: "dynamic", label: "Dynamic (49152-65535)" },
]

export default function PortNumberReference({ t }: { t: Dictionary["components"]["network"] }) {
    const portData = useMemo(() => getPortData(t), [t])
    const categories = getCategories(t)
    const [searchTerm, setSearchTerm] = useState<string>("")
    const [selectedPort, setSelectedPort] = useState<PortInfo | null>(null)
    // Başlangıç değerini doğrudan useState'e ver
    const [filteredPorts, setFilteredPorts] = useState<PortInfo[]>(portData)
    const [categoryFilter, setCategoryFilter] = useState<string>("all")
    const [protocolFilter, setProtocolFilter] = useState<string>("all")
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.searchForAPortNumber
    })
    
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    // Arama
    const search = useCallback((term: string, category: string, protocol: string) => {
        let results = portData

        if (category !== "all") {
            results = results.filter(p => p.category === category)
        }

        if (protocol !== "all") {
            results = results.filter(p => p.protocol === protocol || p.protocol === "Both")
        }

        if (term.trim()) {
            const lowerTerm = term.toLowerCase()
            results = results.filter(p =>
                p.number.toString().includes(lowerTerm) ||
                p.name.toLowerCase().includes(lowerTerm) ||
                p.description.toLowerCase().includes(lowerTerm) ||
                p.usage.some(u => u.toLowerCase().includes(lowerTerm))
            )
        }

        setFilteredPorts(results)
        setSelectedPort(null)

        if (results.length === 0) {
            setStatus({
                type: "error",
                msg: t.noMatchingPort
            })
        } else {
            setStatus({
                type: "ok",
                msg: format(t.portsFound, { count: results.length }),
                meta: format(t.resultCount, { count: results.length })
            })
        }
    }, [portData, t])

    const onSearch = useCallback((val: string) => {
        setSearchTerm(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => search(val, categoryFilter, protocolFilter), 300)
    }, [categoryFilter, protocolFilter, search])

    const onFilterChange = useCallback((category: string, protocol: string) => {
        search(searchTerm, category, protocol)
    }, [searchTerm, search])

    const showToast = (msg: string) => toast.add({ title: msg })

    const copyPortInfo = (port: PortInfo) => {
        const text = `
${port.number} - ${port.name}
${t.protocolName}: ${port.protocol}
${t.categoryName}: ${port.category}
${t.descriptionName}: ${port.description}
${t.usageName}: ${port.usage.join(', ')}
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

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

    const getProtocolColor = (protocol: string): string => {
        const colors: Record<string, string> = {
            TCP: "bg-secondary/35 text-primary border-secondary",
            UDP: "bg-success/20 text-success border-success/30",
            Both: "bg-purple-500/20 text-purple-400 border-purple-500/30",
            SCTP: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
        }
        return colors[protocol] || "bg-foreground/10 text-muted-foreground"
    }

    const getCategoryColor = (category: string): string => {
        const colors: Record<string, string> = {
            "well-known": "bg-warning/20 text-warning border-warning/30",
            registered: "bg-secondary/35 text-primary border-secondary",
            dynamic: "bg-gray-500/20 text-gray-400 border-gray-500/30",
        }
        return colors[category] || "bg-foreground/10 text-muted-foreground"
    }

    const getCategoryLabel = (category: string): string => {
        const labels: Record<string, string> = {
            "well-known": t.wellKnown,
            registered: t.registered,
            dynamic: "Dynamic",
        }
        return labels[category] || category
    }

    return (
        <div className="space-y-4">
            {/* Search & Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <Card className="gap-0 py-0 md:col-span-2">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase mr-2">🔍</span>
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => onSearch(e.target.value)}
                            placeholder="80, HTTP, Database..."
                            className="flex-1 h-6 text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                        />
                        {searchTerm && (
                            <Button variant="ghost" size="xs"
                                onClick={() => {
                                    setSearchTerm("")
                                    search("", categoryFilter, protocolFilter)
                                }}
                                
                            >
                                ✕
                            </Button>
                        )}
                    </div>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.category}</span>
                    </div>
                    <NativeSelect
                        value={categoryFilter}
                        onChange={(e) => {
                            setCategoryFilter(e.target.value)
                            onFilterChange(e.target.value, protocolFilter)
                        }}
                        className="w-full [&_select]:border-0"
                    >
                        {categories.map((cat) => (
                            <NativeSelectOption key={cat.value} value={cat.value}>{cat.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Card>

                <Card className="gap-0 py-0">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.protocol}</span>
                    </div>
                    <NativeSelect
                        value={protocolFilter}
                        onChange={(e) => {
                            setProtocolFilter(e.target.value)
                            onFilterChange(categoryFilter, e.target.value)
                        }}
                        className="w-full [&_select]:border-0"
                    >
                        <NativeSelectOption value="all">{t.all}</NativeSelectOption>
                        <NativeSelectOption value="TCP">TCP</NativeSelectOption>
                        <NativeSelectOption value="UDP">UDP</NativeSelectOption>
                        <NativeSelectOption value="Both">Both</NativeSelectOption>
                    </NativeSelect>
                </Card>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${getDotColor()}`} />
                <span className={getMsgColor()}>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Port List */}
            <Card className="gap-0 py-0">
                <CardHeader className="flex shrink-0 items-center justify-between border-b bg-muted px-3 py-2 [.border-b]:pb-2">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.portList}</span>
                    <span className="text-xs text-muted-foreground/80">{filteredPorts.length} port</span>
                </CardHeader>
                <div className="max-h-[400px] overflow-auto">
                    <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-card border-b border-border">
                        <tr>
                            <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">Port</th>
                            <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.name}</th>
                            <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.protocol}</th>
                            <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.category}</th>
                            <th className="px-3 py-2 text-left text-muted-foreground/80 font-medium">{t.description}</th>
                        </tr>
                        </thead>
                        <tbody>
                        {filteredPorts.map((port) => (
                            <tr
                                key={port.number}
                                onClick={() => setSelectedPort(selectedPort?.number === port.number ? null : port)}
                                className={`border-b border-border hover:bg-foreground/5 cursor-pointer transition-colors ${
                                    selectedPort?.number === port.number ? 'bg-secondary/35' : ''
                                }`}
                            >
                                <td className="px-3 py-2 font-mono text-warning font-medium">{port.number}</td>
                                <td className="px-3 py-2 text-foreground/80">{port.name}</td>
                                <td className="px-3 py-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${getProtocolColor(port.protocol)}`}>
                      {port.protocol}
                    </span>
                                </td>
                                <td className="px-3 py-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${getCategoryColor(port.category)}`}>
                      {getCategoryLabel(port.category)}
                    </span>
                                </td>
                                <td className="px-3 py-2 text-muted-foreground truncate max-w-[200px]">
                                    {port.description}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Detail View */}
            {selectedPort && (
                <div className="border border-border rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-muted border-b border-border">
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-2xl font-bold text-warning">{selectedPort.number}</span>
                                <span className="ml-3 text-lg font-medium text-foreground">{selectedPort.name}</span>
                            </div>
                            <Button variant="outline" size="xs"
                                onClick={() => copyPortInfo(selectedPort)}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </div>

                    <div className="p-4 bg-card space-y-3">
                        <div className="flex flex-wrap gap-3">
              <span className={`text-xs px-2 py-1 rounded ${getProtocolColor(selectedPort.protocol)}`}>
                {t.protocol2}{" "}{selectedPort.protocol}
              </span>
                            <span className={`text-xs px-2 py-1 rounded ${getCategoryColor(selectedPort.category)}`}>
                {getCategoryLabel(selectedPort.category)}
              </span>
                            {selectedPort.isSecure && (
                                <span className="text-xs px-2 py-1 rounded bg-success/20 text-success border border-success/30">
                  {t.secure}
                </span>
                            )}
                            {selectedPort.isCommon && (
                                <span className="text-xs px-2 py-1 rounded bg-secondary/35 text-primary border border-secondary">
                  {t.common}
                </span>
                            )}
                        </div>

                        <div>
                            <div className="text-xs text-muted-foreground">{t.description}</div>
                            <div className="text-sm text-foreground/80 mt-1">{selectedPort.description}</div>
                        </div>

                        <div>
                            <div className="text-xs text-muted-foreground">{t.useCases}</div>
                            <div className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-1">
                                {selectedPort.usage.map((use, i) => (
                                    <span key={i} className="bg-foreground/5 px-2 py-0.5 rounded">
                    {use}
                  </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.portCategories}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-warning font-medium">Well-Known (0-1023)</span>
                        <br />{t.systemAndStandardServices}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-primary font-medium">Registered (1024-49151)</span>
                        <br />{t.applicationSpecificPorts}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-gray-400 font-medium">Dynamic (49152-65535)</span>
                        <br />{t.temporaryEphemeralPorts}
                    </div>
                </div>
            </Card>

        </div>
    )
}