"use client"

import type { Dictionary } from "@/lib/i18n/dictionary"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Card } from "@/components/ui/card"

interface CheatSheetItem {
    category: string
    items: {
        pattern: string
        description: string
        example?: string
    }[]
}

const getCheatSheet = (t: Dictionary["components"]["regex"]): CheatSheetItem[] => [
    {
        category: t.catBasics,
        items: [
            { pattern: ".", description: t.anyChar, example: t.exAnyChar },
            { pattern: "^", description: t.lineStart, example: t.exLineStart },
            { pattern: "$", description: t.lineEnd, example: t.exLineEnd },
            { pattern: "\\", description: t.escapeChar, example: t.exEscape },
            { pattern: "|", description: t.or, example: t.exOr },
            { pattern: "()", description: t.group, example: t.exGroup },
        ]
    },
    {
        category: t.catQuantifiers,
        items: [
            { pattern: "*", description: t.zeroOrMore, example: "a* → '', a, aa, aaa..." },
            { pattern: "+", description: t.oneOrMore, example: "a+ → a, aa, aaa..." },
            { pattern: "?", description: t.zeroOrOne, example: t.exZeroOrOne },
            { pattern: "{n}", description: t.exactlyN, example: "a{3} → aaa" },
            { pattern: "{n,}", description: t.nOrMore, example: "a{2,} → aa, aaa..." },
            { pattern: "{n,m}", description: t.betweenNM, example: "a{2,4} → aa, aaa, aaaa" },
        ]
    },
    {
        category: t.catClasses,
        items: [
            { pattern: "[abc]", description: t.oneOfAbc, example: t.exVowel },
            { pattern: "[^abc]", description: t.notAbc, example: t.exNotDigit },
            { pattern: "[a-z]", description: t.lowerRange, example: t.exLetter },
            { pattern: "[A-Z]", description: t.upperRange, example: t.exUpper },
            { pattern: "[0-9]", description: t.digitRange, example: t.exDigit },
        ]
    },
    {
        category: t.catShorthand,
        items: [
            { pattern: "\\d", description: t.digit, example: "\\d+ → 123, 456" },
            { pattern: "\\D", description: t.nonDigit, example: "\\D+ → abc, !@#" },
            { pattern: "\\w", description: t.wordChar, example: "\\w+ → abc_123" },
            { pattern: "\\W", description: t.nonWordChar, example: "\\W+ → !@#" },
            { pattern: "\\s", description: t.whitespace, example: t.exWhitespace },
            { pattern: "\\S", description: t.nonWhitespace, example: "\\S+ → abc123" },
            { pattern: "\\b", description: t.wordBoundary, example: t.exBoundary },
            { pattern: "\\B", description: t.nonBoundary, example: t.exNonBoundary },
        ]
    },
    {
        category: t.catLookaround,
        items: [
            { pattern: "(?=...)", description: "Positive lookahead", example: t.exLookahead },
            { pattern: "(?!...)", description: "Negative lookahead", example: t.exNegLookahead },
            { pattern: "(?<=...)", description: "Positive lookbehind", example: t.exLookbehind },
            { pattern: "(?<!...)", description: "Negative lookbehind", example: t.exNegLookbehind },
        ]
    },
    {
        category: t.catGroups,
        items: [
            { pattern: "(abc)", description: t.capturing, example: "(abc)+ → abcabc" },
            { pattern: "(?:abc)", description: t.nonCapturing, example: t.exNonCapturing },
            { pattern: "(?<name>...)", description: t.namedGroup, example: t.exNamed },
            { pattern: "\\1", description: t.backreference, example: "(a)b\\1 → aba" },
        ]
    },
    {
        category: t.catCommon,
        items: [
            { pattern: "\\d{4}-\\d{2}-\\d{2}", description: t.dateYmd, example: "2026-06-27" },
            { pattern: "[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}", description: "Email", example: "user@example.com" },
            { pattern: "(https?://)?([\\da-z.-]+)\\.([a-z.]{2,6})([/\\w .-]*)", description: "URL", example: "https://example.com" },
            { pattern: "\\b\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}\\b", description: "IPv4", example: "192.168.1.1" },
            { pattern: "\\+?[0-9]{1,3}?[ -]?[0-9]{3}[ -]?[0-9]{3}[ -]?[0-9]{4}", description: t.phone, example: "+1 555 123 4567" },
        ]
    },
    {
        category: t.catFlags,
        items: [
            { pattern: "i", description: t.flagI, example: "/abc/i → ABC, Abc, abc" },
            { pattern: "g", description: t.flagG, example: t.exFlagG },
            { pattern: "m", description: t.flagM, example: t.exFlagM },
            { pattern: "s", description: t.flagS, example: "/a.b/s → a\nb" },
            { pattern: "u", description: t.flagU, example: t.exFlagU },
        ]
    }
]

export default function RegexCheatSheet({ t }: { t: Dictionary["components"]["regex"] }) {
    const cheatSheetData = getCheatSheet(t)
    const [searchTerm, setSearchTerm] = useState<string>("")
    const [selectedCategory, setSelectedCategory] = useState<string>("all")

    // Kategorileri al
    const categories = ["all", ...cheatSheetData.map(c => c.category)]

    // Filtrele
    const filteredData = cheatSheetData
        .filter(category => selectedCategory === "all" || category.category === selectedCategory)
        .map(category => ({
            ...category,
            items: category.items.filter(item =>
                item.pattern.toLowerCase().includes(searchTerm.toLowerCase()) ||
                item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (item.example && item.example.toLowerCase().includes(searchTerm.toLowerCase()))
            )
        }))
        .filter(category => category.items.length > 0)

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold text-foreground">Regex Cheat Sheet</h1>
                <p className="text-muted-foreground">{t.quickRef}</p>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-wrap gap-4">
                <Input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t.searchPatterns}
                    className="flex-1 min-w-[200px] text-sm"
                />
                <NativeSelect
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    
                >
                    {categories.map(cat => (
                        <NativeSelectOption key={cat} value={cat}>
                            {cat === "all" ? t.allCategories : cat}
                        </NativeSelectOption>
                    ))}
                </NativeSelect>
            </div>

            {/* Cheat Sheet Content */}
            <div className="space-y-6">
                {filteredData.map((category, idx) => (
                    <Card key={idx} className="gap-0 py-0">
                        <div className="px-4 py-3 bg-muted border-b border-border">
                            <h2 className="text-sm font-semibold text-foreground/80">{category.category}</h2>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className="border-b border-border">
                                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">{t.pattern}</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider">{t.description}</th>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-muted-foreground/80 uppercase tracking-wider hidden md:table-cell">{t.example}</th>
                                </tr>
                                </thead>
                                <tbody>
                                {category.items.map((item, i) => (
                                    <tr key={i} className="border-b border-border last:border-0 hover:bg-foreground/5 transition-colors">
                                        <td className="px-4 py-3 font-mono text-warning whitespace-nowrap">
                                            {item.pattern}
                                        </td>
                                        <td className="px-4 py-3 text-foreground/70">
                                            {item.description}
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground font-mono text-xs hidden md:table-cell">
                                            {item.example || "-"}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                ))}

                {filteredData.length === 0 && (
                    <div className="text-center py-12 text-muted-foreground/80">
                        {t.noSearchResults}
                    </div>
                )}
            </div>

            {/* Footer Note */}
            <div className="text-center text-xs text-muted-foreground/80 pt-4 border-t border-border">
                {t.jsSyntaxNote}
            </div>
        </div>
    )
}