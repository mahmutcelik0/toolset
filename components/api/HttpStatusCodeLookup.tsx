"use client"

import { format } from "@/lib/i18n/format"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState, useMemo, useCallback, useRef, useEffect } from "react"
import { toast } from "@/components/ui/toast"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"

type Status = {
    type: "idle" | "ok" | "error"
    msg: string
    meta?: string
}

interface StatusCodeInfo {
    code: number
    title: string
    description: string
    category: "informational" | "success" | "redirection" | "client-error" | "server-error"
    details: string
    examples?: string[]
    commonCauses?: string[]
    solutions?: string[]
}

// HTTP Status Kodları Veritabanı
const getStatusCodes = (t: Dictionary["components"]["api"]): StatusCodeInfo[] => [
    // 1xx - Informational
    {
        code: 100,
        title: "Continue",
        description: t.theFirstPartOfThe,
        category: "informational",
        details: t.tellsTheClientThatThe,
        examples: [t.largeFileUploads, t.complexApiRequests]
    },
    {
        code: 101,
        title: "Switching Protocols",
        description: t.theServerAcceptedTheProtocol,
        category: "informational",
        details: t.usedForWebsocketConnections,
        examples: ["WebSocket Upgrade", "HTTP/2 Upgrade"]
    },
    {
        code: 102,
        title: "Processing",
        description: t.theServerIsProcessingThe,
        category: "informational",
        details: t.usedByWebdavForLong,
        examples: [t.longRunningWebdavOperations]
    },
    {
        code: 103,
        title: "Early Hints",
        description: t.theServerSendsSomeHeaders,
        category: "informational",
        details: t.letsResourcesBePreloadedThrough,
        examples: [t.earlyLoadingOfCssJs]
    },

    // 2xx - Success
    {
        code: 200,
        title: "OK",
        description: t.theRequestSucceeded,
        category: "success",
        details: t.successfulResponseToGetPost,
        examples: [t.pageLoad, t.apiDataResponse]
    },
    {
        code: 201,
        title: "Created",
        description: t.aNewResourceWasCreated,
        category: "success",
        details: t.returnedWhenAPostRequest,
        examples: [t.creatingANewUser, t.addingANewPost]
    },
    {
        code: 202,
        title: "Accepted",
        description: t.theRequestWasAcceptedBut,
        category: "success",
        details: t.usedForAsynchronousOperations,
        examples: [t.emailSendingQueue, t.reportGeneration]
    },
    {
        code: 203,
        title: "Non-Authoritative Information",
        description: t.theResponseCameFromA,
        category: "success",
        details: t.returnedByProxyServers,
        examples: [t.proxyCacheResponses]
    },
    {
        code: 204,
        title: "No Content",
        description: t.theRequestSucceededAndThere,
        category: "success",
        details: t.commonForDeleteRequestsOr,
        examples: [t.deletingARecord, t.afterAnUpdate]
    },
    {
        code: 205,
        title: "Reset Content",
        description: t.theRequestSucceededAndThe,
        category: "success",
        details: t.toClearAFormAfter,
        examples: [t.afterFormSubmission]
    },
    {
        code: 206,
        title: "Partial Content",
        description: t.partOfTheRequestedContent,
        category: "success",
        details: t.whenPartialContentIsRequested,
        examples: ["Video streaming", t.resumingAFileDownload]
    },

    // 3xx - Redirection
    {
        code: 300,
        title: "Multiple Choices",
        description: t.thereAreSeveralOptionsTo,
        category: "redirection",
        details: t.theUserHasToMake,
        examples: [t.alternativeLanguages, t.differentFormatOptions]
    },
    {
        code: 301,
        title: "Moved Permanently",
        description: t.theResourceHasMovedPermanently,
        category: "redirection",
        details: t.mattersForSeoSearchEngines,
        examples: ["HTTP → HTTPS", t.domainChange]
    },
    {
        code: 302,
        title: "Found",
        description: t.theResourceHasMovedTemporarily,
        category: "redirection",
        details: t.usedForTemporaryRedirects,
        examples: [t.seasonalCampaigns, t.temporaryMaintenance]
    },
    {
        code: 303,
        title: "See Other",
        description: t.redirectsToAnotherUrlWith,
        category: "redirection",
        details: t.usedToTurnAPost,
        examples: [t.redirectAfterFormSubmission]
    },
    {
        code: 304,
        title: "Not Modified",
        description: t.theResourceHasNotChanged,
        category: "redirection",
        details: t.usedForCacheValidation,
        examples: [t.browserCache, t.cdnCache]
    },
    {
        code: 307,
        title: "Temporary Redirect",
        description: t.temporaryRedirectThatKeepsThe,
        category: "redirection",
        details: t.like302ButTheMethod,
        examples: [t.postRedirects]
    },
    {
        code: 308,
        title: "Permanent Redirect",
        description: t.permanentRedirectThatKeepsThe,
        category: "redirection",
        details: t.like301ButTheMethod,
        examples: [t.httpHttpsKeepingPost]
    },

    // 4xx - Client Error
    {
        code: 400,
        title: "Bad Request",
        description: t.invalidRequestTheServerCannot,
        category: "client-error",
        details: t.malformedJsonInvalidParameterOr,
        examples: [t.invalidJson, t.missingParameter],
        commonCauses: [t.malformedJson, t.invalidUrl, t.missingRequiredField],
        solutions: [t.validateTheJson, t.checkTheUrl, t.fillInTheRequiredFields]
    },
    {
        code: 401,
        title: "Unauthorized",
        description: t.authenticationIsRequired,
        category: "client-error",
        details: t.theTokenIsMissingOr,
        examples: [t.missingApiKey, t.expiredToken],
        commonCauses: [t.missingToken, t.invalidToken, t.expiredToken],
        solutions: [t.addAToken, t.refreshTheToken, t.useAValidToken]
    },
    {
        code: 403,
        title: "Forbidden",
        description: t.youDoNotHavePermission,
        category: "client-error",
        details: t.notAllowedEvenThoughYou,
        examples: [t.insufficientRole, t.ipBlocklist],
        commonCauses: [t.unauthorizedAccess, t.ipBlock, t.roleLacksPermission],
        solutions: [t.requestAccess, t.checkYourIpAddress, t.useADifferentAccount]
    },
    {
        code: 404,
        title: "Not Found",
        description: t.theResourceWasNotFound,
        category: "client-error",
        details: t.theUrlIsWrongOr,
        examples: [t.wrongUrl, t.deletedResource],
        commonCauses: [t.wrongUrl, t.resourceDeleted, t.caseSensitivity],
        solutions: [t.checkTheUrl, t.makeSureTheResourceExists]
    },
    {
        code: 405,
        title: "Method Not Allowed",
        description: t.theHttpMethodIsNot,
        category: "client-error",
        details: t.forExampleGetWasUsed,
        examples: [t.usingGetOnAPost],
        commonCauses: [t.wrongHttpMethod, t.apiDocumentationNotRead],
        solutions: [t.useTheCorrectMethod, t.checkTheDocumentation]
    },
    {
        code: 406,
        title: "Not Acceptable",
        description: t.theServerCannotProduceA,
        category: "client-error",
        details: t.theServerLacksTheFormat,
        examples: [t.xmlReturnedWhenJsonWas]
    },
    {
        code: 408,
        title: "Request Timeout",
        description: t.theRequestTimedOut,
        category: "client-error",
        details: t.theServerCouldNotComplete,
        examples: [t.slowNetworkConnection]
    },
    {
        code: 409,
        title: "Conflict",
        description: t.theRequestConflictsWithThe,
        category: "client-error",
        details: t.versionConflictOrConcurrentUpdate,
        examples: ["Optimistic locking", t.simultaneousUpdates]
    },
    {
        code: 410,
        title: "Gone",
        description: t.theResourceWasRemovedPermanently,
        category: "client-error",
        details: t.unlike404TheResourceIs,
        examples: [t.endedCampaign, t.removedApiEndpoint]
    },
    {
        code: 411,
        title: "Length Required",
        description: t.theContentLengthHeaderIs,
        category: "client-error",
        details: t.theLengthOfTheRequest,
        examples: [t.largeFileUploads]
    },
    {
        code: 413,
        title: "Payload Too Large",
        description: t.theRequestBodyIsToo,
        category: "client-error",
        details: t.aLimitSetByThe,
        examples: [t.largeFileUpload],
        commonCauses: [t.fileSizeLimitExceeded, t.sendingTooMuchData],
        solutions: [t.reduceTheFileSize, t.useChunkedUpload]
    },
    {
        code: 414,
        title: "URI Too Long",
        description: t.theUrlIsTooLong,
        category: "client-error",
        details: t.tooManyQueryParameters,
        examples: [t.longQueryParameters]
    },
    {
        code: 415,
        title: "Unsupported Media Type",
        description: t.unsupportedMediaType,
        category: "client-error",
        details: t.theContentTypeHeaderIs,
        examples: [t.jsonExpectedInsteadOfXml, t.wrongFormat]
    },
    {
        code: 429,
        title: "Too Many Requests",
        description: t.tooManyRequestsWereSent,
        category: "client-error",
        details: t.theRateLimitWasExceeded,
        examples: ["API rate limiting"],
        commonCauses: [t.rateLimitExceeded, t.sendingRequestsTooOften],
        solutions: [t.wait, t.raiseTheRateLimit]
    },

    // 5xx - Server Error
    {
        code: 500,
        title: "Internal Server Error",
        description: t.theServerHitAnUnexpected,
        category: "server-error",
        details: t.anExceptionOccurredOnThe,
        examples: [t.databaseError, t.nullReference],
        commonCauses: [t.databaseConnectionError, t.codeBug, t.serverOutOfResources],
        solutions: [t.checkTheServerLogs, t.addErrorHandling, t.increaseServerResources]
    },
    {
        code: 501,
        title: "Not Implemented",
        description: t.theServerCannotFulfilThe,
        category: "server-error",
        details: t.theHttpMethodIsNot2,
        examples: [t.unsupportedHttpMethod]
    },
    {
        code: 502,
        title: "Bad Gateway",
        description: t.aProxyOrGatewayReceived,
        category: "server-error",
        details: t.theUpstreamServerReturnedAn,
        examples: [t.nginxProxyError]
    },
    {
        code: 503,
        title: "Service Unavailable",
        description: t.theServerIsTemporarilyUnable,
        category: "server-error",
        details: t.maintenanceOverloadOrShutdown,
        examples: [t.serverMaintenance, t.heavyTraffic]
    },
    {
        code: 504,
        title: "Gateway Timeout",
        description: t.aGatewayOrProxyTimed,
        category: "server-error",
        details: t.theUpstreamServerDidNot,
        examples: [t.slowUpstreamServer]
    },
    {
        code: 505,
        title: "HTTP Version Not Supported",
        description: t.theHttpVersionIsNot,
        category: "server-error",
        details: t.theServerDoesNotSupport,
        examples: [t.tryingHttp3]
    },
]

export default function HttpStatusCodeLookup({ t }: { t: Dictionary["components"]["api"] }) {
    const statusCodes = useMemo(() => getStatusCodes(t), [t])
    const [searchTerm, setSearchTerm] = useState<string>("")
    const [selectedCode, setSelectedCode] = useState<number | null>(null)
    const [filteredCodes, setFilteredCodes] = useState<StatusCodeInfo[]>(statusCodes)
    const [status, setStatus] = useState<Status>({
        type: "idle",
        msg: t.searchForAnHttpStatus
    })
    
    const [categoryFilter, setCategoryFilter] = useState<string>("all")
    const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

    // Arama
    const search = useCallback((term: string, category: string) => {
        let results = statusCodes

        // Kategori filtresi
        if (category !== "all") {
            results = results.filter(c => c.category === category)
        }

        // Metin araması
        if (term.trim()) {
            const lowerTerm = term.toLowerCase()
            results = results.filter(c =>
                c.code.toString().includes(lowerTerm) ||
                c.title.toLowerCase().includes(lowerTerm) ||
                c.description.toLowerCase().includes(lowerTerm) ||
                c.details.toLowerCase().includes(lowerTerm)
            )
        }

        setFilteredCodes(results)
        setSelectedCode(null)

        if (results.length === 0) {
            setStatus({
                type: "error",
                msg: t.noMatchingStatusCode
            })
        } else {
            setStatus({
                type: "ok",
                msg: format(t.codesFound, { count: results.length }),
                meta: format(t.resultCount, { count: results.length })
            })
        }
    }, [t, statusCodes])

    // Input değişikliği
    const onSearch = useCallback((val: string) => {
        setSearchTerm(val)
        clearTimeout(debounce.current)
        debounce.current = setTimeout(() => search(val, categoryFilter), 300)
    }, [categoryFilter, search])

    // Kategori değişikliği
    const onCategoryChange = useCallback((category: string) => {
        setCategoryFilter(category)
        search(searchTerm, category)
    }, [searchTerm, search])

    // Toast
    const showToast = (msg: string) => toast.add({ title: msg })

    // Kopyala
    const copyCodeInfo = (code: StatusCodeInfo) => {
        const text = `
${code.code} ${code.title}
${code.description}
${code.details}
${t.category}: ${code.category}
    `.trim()
        navigator.clipboard.writeText(text).then(() => showToast(t.copied))
    }

    // Kategori etiketleri
    const categoryLabels: Record<string, { label: string; color: string }> = {
        informational: { label: t.n1xxInformational, color: "bg-secondary/35 text-primary border-secondary" },
        success: { label: t.n2xxSuccess, color: "bg-success/20 text-success border-success/30" },
        redirection: { label: t.n3xxRedirection, color: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30" },
        "client-error": { label: t.n4xxClientError, color: "bg-warning/20 text-warning border-warning/30" },
        "server-error": { label: t.n5xxServerError, color: "bg-destructive/20 text-destructive border-destructive/30" },
    }

    // Seçili kod
    const selected = selectedCode !== null ? statusCodes.find(c => c.code === selectedCode) : null

    // Kategori filtre seçenekleri
    const categoryOptions = [
        { value: "all", label: t.all },
        { value: "informational", label: t.n1xxInformational2 },
        { value: "success", label: t.n2xxSuccess2 },
        { value: "redirection", label: t.n3xxRedirection2 },
        { value: "client-error", label: t.n4xxClientError2 },
        { value: "server-error", label: t.n5xxServerError2 },
    ]

    return (
        <div className="space-y-4">
            {/* Search */}
            <div className="flex flex-wrap gap-2">
                <Card className="gap-0 py-0 flex-1 min-w-[150px]">
                    <div className="flex items-center px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase mr-2">🔍</span>
                        <Input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => onSearch(e.target.value)}
                            placeholder="404, 200, Not Found, Bad Request..."
                            className="flex-1 h-6 text-sm rounded-none border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
                        />
                        {searchTerm && (
                            <Button variant="ghost" size="xs"
                                onClick={() => {
                                    setSearchTerm("")
                                    search("", categoryFilter)
                                }}
                                
                            >
                                ✕
                            </Button>
                        )}
                    </div>
                </Card>
                <Card className="gap-0 py-0">
                    <div className="px-3 py-2 bg-muted border-b border-border">
                        <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.category}</span>
                    </div>
                    <NativeSelect
                        value={categoryFilter}
                        onChange={(e) => onCategoryChange(e.target.value)}
                        className="min-w-[120px] [&_select]:border-0"
                    >
                        {categoryOptions.map((opt) => (
                            <NativeSelectOption key={opt.value} value={opt.value}>{opt.label}</NativeSelectOption>
                        ))}
                    </NativeSelect>
                </Card>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 text-xs font-mono min-h-5">
                <div className={`w-1.5 h-1.5 rounded-full ${
                    status.type === "ok" ? "bg-success" :
                        status.type === "error" ? "bg-destructive" :
                            "bg-foreground/20"
                }`} />
                <span className={
                    status.type === "ok" ? "text-success" :
                        status.type === "error" ? "text-destructive" :
                            "text-muted-foreground"
                }>{status.msg}</span>
                {status.meta && <span className="text-muted-foreground/80 ml-auto">{status.meta}</span>}
            </div>

            {/* Results Grid */}
            {filteredCodes.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
                    {filteredCodes.map((code) => {
                        const catInfo = categoryLabels[code.category]
                        return (
                            <Button variant={selectedCode === code.code ? "secondary" : "outline"}
                                key={code.code}
                                onClick={() => setSelectedCode(selectedCode === code.code ? null : code.code)}
                                className="p-3 text-center"
                            >
                                <div className="text-lg font-bold text-foreground">{code.code}</div>
                                <div className="text-[10px] text-muted-foreground truncate">{code.title}</div>
                                <div className={`text-[8px] mt-1 px-1.5 py-0.5 rounded ${catInfo.color}`}>
                                    {catInfo.label.split(' ')[0]}
                                </div>
                            </Button>
                        )
                    })}
                </div>
            )}

            {/* Detail View */}
            {selected && (
                <div className="border border-border rounded-xl overflow-hidden">
                    {/* Header */}
                    <div className={`px-4 py-3 ${categoryLabels[selected.category].color} border-b`}>
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-2xl font-bold">{selected.code}</span>
                                <span className="ml-3 text-lg font-medium">{selected.title}</span>
                            </div>
                            <Button variant="outline" size="xs"
                                onClick={() => copyCodeInfo(selected)}
                                
                            >
                                {t.copy}
                            </Button>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="p-4 bg-card space-y-4">
                        <div>
                            <div className="text-xs text-muted-foreground">{t.description}</div>
                            <div className="text-sm text-foreground/80 mt-1">{selected.description}</div>
                        </div>

                        <div>
                            <div className="text-xs text-muted-foreground">{t.details}</div>
                            <div className="text-sm text-muted-foreground mt-1">{selected.details}</div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {selected.examples && selected.examples.length > 0 && (
                                <div>
                                    <div className="text-xs text-muted-foreground">{t.exampleUse}</div>
                                    <div className="text-sm text-muted-foreground mt-1">
                                        {selected.examples.map((ex, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="text-muted-foreground/80">•</span>
                                                {ex}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {selected.commonCauses && selected.commonCauses.length > 0 && (
                                <div>
                                    <div className="text-xs text-muted-foreground">{t.commonCauses}</div>
                                    <div className="text-sm text-muted-foreground mt-1">
                                        {selected.commonCauses.map((cause, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="text-warning">⚠</span>
                                                {cause}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {selected.solutions && selected.solutions.length > 0 && (
                                <div>
                                    <div className="text-xs text-muted-foreground">{t.suggestedFixes}</div>
                                    <div className="text-sm text-muted-foreground mt-1">
                                        {selected.solutions.map((solution, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="text-success">✓</span>
                                                {solution}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="pt-2 border-t border-border">
              <span className={`text-xs px-2 py-1 rounded ${categoryLabels[selected.category].color}`}>
                {categoryLabels[selected.category].label}
              </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Info */}
            <Card className="gap-0 py-0">
                <div className="px-3 py-2 bg-muted border-b border-border">
                    <span className="text-xs font-medium tracking-widest text-muted-foreground/80 uppercase">{t.httpStatusCodes}</span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                    <div className="text-muted-foreground">
                        <span className="text-primary font-medium">1xx</span>
                        <br />{t.informationalRequestReceivedProcessingContinues}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-success font-medium">2xx</span>
                        <br />{t.successTheRequestCompleted}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-cyan-400 font-medium">3xx</span>
                        <br />{t.redirectionFurtherActionNeeded}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-warning font-medium">4xx</span>
                        <br />{t.clientErrorTheRequestHas}
                    </div>
                    <div className="text-muted-foreground">
                        <span className="text-destructive font-medium">5xx</span>
                        <br />{t.serverErrorTheServerCould}
                    </div>
                </div>
            </Card>

        </div>
    )
}