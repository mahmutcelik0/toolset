import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import UuidGenerator from "@/components/uuid/UuidGenerator"

export const metadata: Metadata = {
    title: "UUID Generator - Generate UUID v4 Online Free",
    description: "UUID v4 (Universally Unique Identifier) oluşturun. Rastgele 128-bit UUID üretici. Ücretsiz online UUID generator.",
    alternates: { canonical: "https://toolsetapp.com/uuid-generator" },
    openGraph: {
        title: "UUID Generator - Online Tool",
        description: "UUID v4 oluştur. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/uuid-generator",
        type: "website",
    },
    keywords: "uuid generator, uuid v4, generate uuid, unique id generator, random id, uuid",
}

export default function UuidGeneratorPage() {
    return (
        <ToolLayout
            title="UUID Generator"
            description="UUID v4 (Universally Unique Identifier) oluşturun — ücretsiz, kayıt gerektirmez."
            toolId="uuid-generator"
        >
            <UuidGenerator />
        </ToolLayout>
    )
}