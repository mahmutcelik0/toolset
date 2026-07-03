import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import TextDiff from "@/components/text/TextDiff"

export const metadata: Metadata = {
    title: "Text Diff - Compare Text Online Free",
    description: "İki metni karşılaştırın ve farkları görün. Satır, kelime veya karakter bazında diff. Ücretsiz online text diff aracı.",
    alternates: { canonical: "https://toolsetapp.com/text-diff" },
    openGraph: {
        title: "Text Diff - Online Tool",
        description: "İki metni karşılaştır ve farkları gör. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/text-diff",
        type: "website",
    },
    keywords: "text diff, compare text, diff checker, text comparison, line diff, word diff",
}

export default function TextDiffPage() {
    return (
        <ToolLayout
            title="Text Diff"
            description="İki metni anında karşılaştırın ve farkları görün — ücretsiz, kayıt gerektirmez."
            toolId="text-diff"
        >
            <TextDiff />
        </ToolLayout>
    )
}