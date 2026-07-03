import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import TimestampGenerator from "@/components/time/TimestampGenerator"

export const metadata: Metadata = {
    title: "Timestamp Generator - Generate Timestamps Online Free",
    description: "Unix, milliseconds, ISO 8601, UTC ve daha fazla formatında zaman damgası oluşturun. Ücretsiz online timestamp generator.",
    alternates: { canonical: "https://toolsetapp.com/timestamp-generator" },
    openGraph: {
        title: "Timestamp Generator - Online Tool",
        description: "Zaman damgası oluştur. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/timestamp-generator",
        type: "website",
    },
    keywords: "timestamp generator, time generator, unix timestamp, iso timestamp, date generator",
}

export default function TimestampGeneratorPage() {
    return (
        <ToolLayout
            title="Timestamp Generator"
            description="Farklı formatlarda zaman damgası oluşturun — ücretsiz, kayıt gerektirmez."
            toolId="timestamp-generator"
        >
            <TimestampGenerator />
        </ToolLayout>
    )
}