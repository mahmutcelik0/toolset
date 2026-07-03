import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import CharacterCounter from "@/components/text/CharacterCounter"

export const metadata: Metadata = {
    title: "Character Counter - Count Characters Online Free",
    description: "Karakter sayısını, harf, rakam, boşluk ve özel karakterleri hesaplayın. Ücretsiz online karakter sayacı aracı.",
    alternates: { canonical: "https://toolsetapp.com/character-counter" },
    openGraph: {
        title: "Character Counter - Online Tool",
        description: "Karakter sayısını hesapla. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/character-counter",
        type: "website",
    },
    keywords: "character counter, karakter sayacı, char counter, text statistics, character count",
}

export default function CharacterCounterPage() {
    return (
        <ToolLayout
            title="Character Counter"
            description="Karakter sayısını ve istatistikleri anında hesaplayın — ücretsiz, kayıt gerektirmez."
            toolId="character-counter"
        >
            <CharacterCounter />
        </ToolLayout>
    )
}