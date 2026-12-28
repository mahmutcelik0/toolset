"use client"

import Link from "next/link"
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { localePath, type Locale } from "@/lib/i18n/config"
import styles from "./FloatingFiles.module.css"

type Tone = "lime" | "cobalt" | "red" | "amber" | "violet" | "teal"

// Konum yüzdedir; side, kenardan uzaklığın hangi taraftan ölçüldüğünü söyler
type Spot = { side: "left" | "right"; x: number; y: number; depth: number; tilt: number; delay: number }

const place = ({ x, y, depth, tilt, delay }: Spot) =>
  ({ "--x": `${x}%`, "--y": `${y}%`, "--depth": depth, "--tilt": `${tilt}deg`, "--delay": `${delay}s` }) as CSSProperties

function Sheet({ ext, tone }: { ext: string; tone: Tone }) {
  return (
    <span className={styles.sheet} data-tone={tone}>
      <i />
      <i />
      <i />
      <b data-label={ext} />
    </span>
  )
}

// Dönünce hedef biçimi gösteren dosya: PDF → DOCX gibi
const flips: (Spot & { slug: string; from: [string, Tone]; to: [string, Tone] })[] = [
  { slug: "pdf-to-word", from: ["PDF", "red"], to: ["DOCX", "cobalt"], side: "left", x: 6, y: 9, depth: 1, tilt: -12, delay: 0 },
  { slug: "xml-to-json", from: ["XML", "amber"], to: ["JSON", "lime"], side: "left", x: 13, y: 41, depth: 0.6, tilt: 9, delay: -2.5 },
  { slug: "heic-to-jpg", from: ["HEIC", "violet"], to: ["JPG", "teal"], side: "left", x: 4, y: 70, depth: 0.85, tilt: -6, delay: -4 },
  { slug: "jpg-to-png", from: ["JPG", "teal"], to: ["PNG", "violet"], side: "right", x: 7, y: 12, depth: 0.9, tilt: 11, delay: -1.5 },
  { slug: "csv-to-excel", from: ["CSV", "lime"], to: ["XLSX", "teal"], side: "right", x: 13, y: 45, depth: 0.55, tilt: -10, delay: -5 },
]

function Item({ lang, slug, className, children, ...spot }: Spot & { lang: Locale; slug: string; className?: string; children: ReactNode }) {
  return (
    // Aynı araçlara menüden ulaşılır; bu süslemeler klavye ve ekran okuyucudan gizlidir
    <Link href={localePath(lang, `/${slug}`)} tabIndex={-1} prefetch={false} data-side={spot.side} className={`${styles.item} ${className ?? ""}`} style={place(spot)}>
      <span className={styles.float}>{children}</span>
    </Link>
  )
}

export default function FloatingFiles({ lang }: { lang: Locale }) {
  const root = useRef<HTMLDivElement>(null)

  // İmleç ve kaydırma yalnızca iki CSS değişkenini günceller
  useEffect(() => {
    const el = root.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let frame = 0
    let x = 0
    let y = 0
    const apply = () => {
      frame = 0
      el.style.setProperty("--px", x.toFixed(3))
      el.style.setProperty("--py", y.toFixed(3))
      el.style.setProperty("--scroll", String(Math.min(window.scrollY, 900)))
    }
    const schedule = () => { frame ||= requestAnimationFrame(apply) }
    const move = (e: PointerEvent) => {
      x = (e.clientX / window.innerWidth) * 2 - 1
      y = (e.clientY / window.innerHeight) * 2 - 1
      schedule()
    }
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("scroll", schedule)
    }
  }, [])

  return (
    <div ref={root} aria-hidden="true" className={styles.scene}>
      {flips.map(({ slug, from, to, ...spot }) => (
        <Item key={slug} lang={lang} slug={slug} {...spot}>
          <span className={styles.flip}>
            <Sheet ext={from[0]} tone={from[1]} />
            <Sheet ext={to[0]} tone={to[1]} />
          </span>
        </Item>
      ))}

      {/* Ortadan ikiye kesilen PDF */}
      <Item lang={lang} slug="pdf-splitter" side="right" x={3} y={73} depth={0.8} tilt={8} delay={-3}>
        <span className={styles.split}>
          <Sheet ext="PDF" tone="red" />
          <Sheet ext="PDF" tone="red" />
          <em data-label="✂" />
        </span>
      </Item>

      {/* Dönen küpler: QR ve JSON */}
      {[
        { slug: "qr-generator", face: "qr", side: "right" as const, x: 24, y: 4, depth: 0.45, tilt: 0, delay: -6 },
        { slug: "json-formatter", face: "{ }", side: "left" as const, x: 23, y: 82, depth: 0.5, tilt: 0, delay: -1 },
      ].map(({ slug, face, ...spot }) => (
        <Item key={slug} lang={lang} slug={slug} className={styles.wideOnly} {...spot}>
          <span className={styles.cube}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} data-label={face === "qr" ? "" : face} data-qr={face === "qr" || undefined} />
            ))}
          </span>
        </Item>
      ))}

      {/* Fermuarlı ZIP destesi: dosyalar açılıp toplanır */}
      <Item lang={lang} slug="zip-creator" side="left" x={21} y={5} depth={0.4} tilt={-8} delay={-7} className={styles.wideOnly}>
        <span className={styles.stack}>
          <Sheet ext="TXT" tone="teal" />
          <Sheet ext="PNG" tone="violet" />
          <Sheet ext="ZIP" tone="amber" />
        </span>
      </Item>
    </div>
  )
}
