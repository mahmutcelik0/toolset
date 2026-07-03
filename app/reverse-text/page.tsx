import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import ReverseText from "@/components/text/ReverseText"

export const metadata: Metadata = {
    title: "Reverse Text - Reverse Text Online Free",
    description: "Metni ters çevirin. Tam metin, kelimeler, satırlar veya karakterler olarak ters çevirme. Ücretsiz online reverse text aracı.",
    alternates: { canonical: "https://toolsetapp.com/reverse-text" },
    openGraph: {
        title: "Reverse Text - Online Tool",
        description: "Metni ters çevir. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/reverse-text",
        type: "website",
    },
    keywords: "reverse text, text reverser, reverse string, reverse words, reverse lines",
}

export default function ReverseTextPage() {
    return (
        <ToolLayout
            title="Reverse Text"
            description="Metni anında ters çevirin — ücretsiz, kayıt gerektirmez."
            toolId="reverse-text"
        >
            <ReverseText />
        </ToolLayout>
    )
}