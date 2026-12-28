// docx-preview'un yazdırmada eksik kalan yerleri: bölüm sonları, sayfa numaraları, varsayılan kenar boşluğu
// ve her sayfada tekrar eden üst/alt bilgi.

// Kütüphanenin ayrıştırdığı belge ağacı (yalnızca kullandığımız alanlar)
type Node = { type?: string; instruction?: string; text?: string; children?: Node[]; sectionProps?: { type?: string } }
type Parsed = {
  documentPart: { body: Node & { children: Node[]; props?: { type?: string } } }
  parts: { rootElement?: Node }[]
}

const isPageField = (node: Node): boolean => /^\s*PAGE\b/.test(node.instruction ?? (node.type === "instruction" ? node.text ?? "" : ""))
const hasPageField = (node: Node): boolean => isPageField(node) || (node.children?.some(hasPageField) ?? false)

/** Ayrıştırılan belgeyi düzeltir; sayfa numarası alanı varsa true döner */
export function fixDocument(parsed: unknown) {
  const { documentPart, parts } = parsed as Parsed
  const { children, props } = documentPart.body

  // Kütüphane yön/boyut değişiminde bölümü yanlış yerden böler; "sürekli" olmayan her bölüm sonuna sayfa sonu koy
  const ends = children.filter((node) => node.sectionProps)
  ends.forEach((paragraph, i) => {
    const next = ends[i + 1]?.sectionProps ?? props
    if (next?.type !== "continuous") (paragraph.children ??= []).push({ type: "run", children: [{ type: "break", break: "page" } as Node] })
  })

  // Sayfa numarası alanları boş basılır ("Sayfa /"); paragrafı kaldırıp numarayı yazdırma kuralıyla ekleriz
  let numbered = false
  for (const { rootElement } of parts) {
    if (rootElement?.type !== "header" && rootElement?.type !== "footer") continue
    const kept = rootElement.children?.filter((node) => !hasPageField(node)) ?? []
    if (kept.length !== (rootElement.children?.length ?? 0)) numbered = true
    rootElement.children = kept
  }
  return numbered
}

const A4 = { width: "210mm", minHeight: "297mm", padding: "25mm" }

/** Ekrandaki sayfaları yazdırmaya hazırlar ve yazdırma stilini döndürür */
export function preparePages(doc: Document, sections: HTMLElement[], numbered: boolean) {
  const pages = sections.map((section, i) => {
    const { style } = section
    // Kenar boşluğu tanımlamayan belgeler (bazı programların ürettiği) kenara yapışmasın
    if (!style.width) Object.assign(style, A4)
    const margin = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map((v) => v || "0").join(" ")
    style.setProperty("page", `s${i}`)

    // Tablonun thead/tfoot bölümleri her basılı sayfada tekrarlanır
    const header = section.querySelector(":scope > header")
    const footer = section.querySelector(":scope > footer")
    if (header || footer) {
      const table = doc.createElement("table")
      table.className = "page-frame"
      const cell = (tag: "thead" | "tbody" | "tfoot", nodes: Element[]) => {
        const group = doc.createElement(tag)
        group.insertRow().insertCell().append(...nodes)
        table.append(group)
      }
      if (header) cell("thead", [header])
      cell("tbody", [...section.children].filter((el) => el !== header && el !== footer))
      if (footer) cell("tfoot", [footer])
      section.append(table)
    }

    const number = numbered ? ` @bottom-center { content: counter(page) " / " counter(pages); font: 10pt serif; }` : ""
    return `@page s${i} { size: ${style.width} ${style.minHeight || A4.minHeight}; margin: ${margin};${number} }`
  })

  return `${pages.join("\n")}
.page-frame { width: 100%; border-collapse: collapse; }
.page-frame > * > tr > td { padding: 0 !important; border: 0 !important; vertical-align: top; }
@media print {
  * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  body { zoom: 1 !important; margin: 0; background: #fff !important; }
  .docx-wrapper { display: block !important; padding: 0 !important; background: none !important; }
  .docx-wrapper > section.docx { display: block !important; width: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; overflow: visible !important; break-after: page; }
  .docx-wrapper > section.docx:last-of-type { break-after: auto; }
  section.docx header, section.docx footer { min-height: 0 !important; margin-top: 0 !important; margin-bottom: 0 !important; }
}`
}
