// Yapılandırılmış veri (bkz. Next.js JSON-LD rehberi): "<" kaçırılır
export default function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
}
