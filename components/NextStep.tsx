"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import { toolsForFiles } from "@/lib/detect"
import { DOWNLOAD_EVENT } from "@/lib/download"
import { setHandoff } from "@/lib/handoff"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { localePath } from "@/lib/i18n/config"
import { pageToolIds, type PageSlug } from "@/lib/pages"

/** Bir araç dosya indirdiğinde, aynı dosyayla devam edilebilecek araçları önerir */
export default function NextStep() {
  const { lang, ui, tools } = useI18n()
  const current = usePathname().split("/").pop()
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    const listen = (e: Event) => {
      const { blob, name } = (e as CustomEvent<{ blob: Blob; name: string }>).detail
      setFile(new File([blob], name, { type: blob.type }))
    }
    window.addEventListener(DOWNLOAD_EVENT, listen)
    return () => window.removeEventListener(DOWNLOAD_EVENT, listen)
  }, [])

  if (!file) return null
  // ZIP gibi son ürünlerde ve aracın kendisinde öneri gösterilmez
  const slugs = /\.(zip|ico|txt)$/i.test(file.name) ? [] : toolsForFiles([file]).filter((slug) => slug !== current && slug !== "zip-creator" && slug !== "file-hash-checker").slice(0, 5)
  if (!slugs.length) return null

  return (
    <div data-testid="next-step" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
      <p className="truncate text-xs text-muted-foreground">{ui.nextStep} · {file.name}</p>
      <div className="flex flex-wrap gap-2">
        {slugs.map((slug) => (
          <Link key={slug} href={localePath(lang, `/${slug}`)} className={buttonVariants({ variant: "outline", size: "sm" })} onClick={() => setHandoff({ files: [file] })}>
            {tools[pageToolIds[slug as PageSlug] as keyof typeof tools].name}
          </Link>
        ))}
      </div>
    </div>
  )
}
