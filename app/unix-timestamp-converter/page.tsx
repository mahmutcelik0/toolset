import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import UnixTimestampConverter from "@/components/time/UnixTimestampConverter"

export const metadata: Metadata = {
    title: "Unix Timestamp Converter - Convert Unix Timestamps Online Free",
    description: "Unix timestamp'leri insan tarafından okunabilir tarihlere dönüştürün. Ücretsiz online Unix timestamp converter.",
    alternates: { canonical: "https://toolsetapp.com/unix-timestamp-converter" },
    openGraph: {
        title: "Unix Timestamp Converter - Online Tool",
        description: "Unix timestamp'leri tarihe dönüştür. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/unix-timestamp-converter",
        type: "website",
    },
    keywords: "unix timestamp converter, unix time converter, timestamp to date, epoch converter, timestamp converter",
}

export default function UnixTimestampConverterPage() {
    return (
        <ToolLayout
            title="Unix Timestamp Converter"
            description="Unix timestamp'leri anında insan tarafından okunabilir tarihlere dönüştürün — ücretsiz, kayıt gerektirmez."
            toolId="unix-timestamp-converter"
        >
            <UnixTimestampConverter />
        </ToolLayout>
    )
}