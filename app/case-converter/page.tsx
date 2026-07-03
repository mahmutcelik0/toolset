import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import CaseConverter from "@/components/text/CaseConverter"

export const metadata: Metadata = {
    title: "Case Converter - Convert Text Case Online Free",
    description: "Metinleri farklı case formatlarına dönüştürün. Lowercase, Uppercase, Title Case, Camel Case ve daha fazlası. Ücretsiz online case converter.",
    alternates: { canonical: "https://toolsetapp.com/case-converter" },
    openGraph: {
        title: "Case Converter - Online Tool",
        description: "Metinleri farklı case formatlarına dönüştür. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/case-converter",
        type: "website",
    },
    keywords: "case converter, text converter, lowercase, uppercase, title case, camel case, snake case, kebab case",
}

export default function CaseConverterPage() {
    return (
        <ToolLayout
            title="Case Converter"
            description="Metinleri farklı case formatlarına anında dönüştürün — ücretsiz, kayıt gerektirmez."
            toolId="case-converter"
        >
            <CaseConverter />
        </ToolLayout>
    )
}