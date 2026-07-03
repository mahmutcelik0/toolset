import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import NanoIdGenerator from "@/components/uuid/NanoIdGenerator"

export const metadata: Metadata = {
    title: "Nano ID Generator - Generate Nano IDs Online Free",
    description: "Nano ID oluşturun. Küçük, güvenli, URL dostu benzersiz kimlik üretici. Ücretsiz online Nano ID generator.",
    alternates: { canonical: "https://toolsetapp.com/nano-id-generator" },
    openGraph: {
        title: "Nano ID Generator - Online Tool",
        description: "Nano ID oluştur. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/nano-id-generator",
        type: "website",
    },
    keywords: "nano id generator, nanoid, generate nano id, unique id, random id, nanoid generator",
}

export default function NanoIdGeneratorPage() {
    return (
        <ToolLayout
            title="Nano ID Generator"
            description="Küçük, güvenli, URL dostu Nano ID oluşturun — ücretsiz, kayıt gerektirmez."
            toolId="nano-id-generator"
        >
            <NanoIdGenerator />
        </ToolLayout>
    )
}