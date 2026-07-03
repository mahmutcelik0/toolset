import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import WordCounter from "@/components/text/WordCounter"

export const metadata: Metadata = {
    title: "Word Counter - Count Words, Characters, Sentences Online Free",
    description: "Kelime, karakter, cümle ve paragraf sayısını hesaplayın. Ücretsiz online word counter aracı.",
    alternates: { canonical: "https://toolsetapp.com/word-counter" },
    openGraph: {
        title: "Word Counter - Online Tool",
        description: "Kelime ve karakter sayısını hesapla. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/word-counter",
        type: "website",
    },
    keywords: "word counter, kelime sayacı, character counter, word count, text statistics",
}

export default function WordCounterPage() {
    return (
        <ToolLayout
            title="Word Counter"
            description="Kelime, karakter, cümle ve paragraf sayısını anında hesaplayın — ücretsiz, kayıt gerektirmez."
            toolId="word-counter"
        >
            <WordCounter />
        </ToolLayout>
    )
}