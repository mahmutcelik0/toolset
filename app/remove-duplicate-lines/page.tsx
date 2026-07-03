import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import RemoveDuplicateLines from "@/components/text/RemoveDuplicateLines"

export const metadata: Metadata = {
    title: "Remove Duplicate Lines - Remove Duplicate Lines Online Free",
    description: "Metin içindeki tekrarlayan satırları temizleyin. Benzersiz satırlar elde etmek için ücretsiz online duplicate line remover.",
    alternates: { canonical: "https://toolsetapp.com/remove-duplicate-lines" },
    openGraph: {
        title: "Remove Duplicate Lines - Online Tool",
        description: "Tekrarlayan satırları temizle. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/remove-duplicate-lines",
        type: "website",
    },
    keywords: "remove duplicate lines, duplicate lines remover, deduplicate, unique lines, text deduplication",
}

export default function RemoveDuplicateLinesPage() {
    return (
        <ToolLayout
            title="Remove Duplicate Lines"
            description="Metin içindeki tekrarlayan satırları anında temizleyin — ücretsiz, kayıt gerektirmez."
            toolId="remove-duplicate-lines"
        >
            <RemoveDuplicateLines />
        </ToolLayout>
    )
}