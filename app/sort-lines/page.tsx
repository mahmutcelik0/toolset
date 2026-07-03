import type { Metadata } from "next"
import ToolLayout from "@/components/ToolLayout"
import SortLines from "@/components/text/SortLines"

export const metadata: Metadata = {
    title: "Sort Lines - Sort Text Lines Online Free",
    description: "Metin satırlarını alfabetik, uzunluk, sayısal veya rastgele sıralayın. Ücretsiz online line sorter aracı.",
    alternates: { canonical: "https://toolsetapp.com/sort-lines" },
    openGraph: {
        title: "Sort Lines - Online Tool",
        description: "Metin satırlarını sırala. Ücretsiz, kayıt gerekmez.",
        url: "https://toolsetapp.com/sort-lines",
        type: "website",
    },
    keywords: "sort lines, line sorter, alphabetical sort, sort text, shuffle lines, random sort",
}

export default function SortLinesPage() {
    return (
        <ToolLayout
            title="Sort Lines"
            description="Metin satırlarını anında sıralayın — ücretsiz, kayıt gerektirmez."
            toolId="sort-lines"
        >
            <SortLines />
        </ToolLayout>
    )
}