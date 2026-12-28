import Link from "next/link"
import FloatingFiles from "@/components/home/FloatingFiles"
import SmartDrop from "@/components/home/SmartDrop"
import ToolSearch from "@/components/ToolSearch"
import { Badge } from "@/components/ui/badge"
import { Kbd } from "@/components/ui/kbd"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"
import { pageToolIds } from "@/lib/pages"
import { getToolById, heroPopularIds, TOTAL_TOOL_COUNT } from "@/lib/tools"

export default function HeroSearch({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.ui
  const names = Object.fromEntries(Object.entries(pageToolIds).map(([slug, id]) => [slug, dict.tools[id].name]))

  return (
    <section className="relative border-b px-6 pt-36 pb-16 lg:pt-20 text-center">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_90%_at_50%_0%,color-mix(in_srgb,var(--secondary)_55%,transparent),transparent_70%)]" />
      <FloatingFiles lang={lang} />

      <div className="pointer-events-none relative mx-auto flex max-w-3xl flex-col items-center gap-6 *:pointer-events-auto">
        <Badge>{format(t.footerCount, { count: TOTAL_TOOL_COUNT })}</Badge>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight text-balance sm:text-6xl">{t.heroTitle}</h1>
        <p className="text-base text-foreground/75 sm:text-lg">{t.heroSubtitle}</p>

        <div className="w-full max-w-xl">
          <ToolSearch variant="hero" />
        </div>

        <SmartDrop lang={lang} t={t.smartDrop} names={names} />

        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
          <span>{t.popular}</span>
          {heroPopularIds.map((id) => {
            const tool = getToolById(id)
            if (!tool?.href) return null

            return (
              <Badge key={id} variant="outline" render={<Link href={localePath(lang, tool.href)} />}>
                {dict.tools[id].name}
              </Badge>
            )
          })}
        </div>

        <p className="text-xs text-muted-foreground">
          {t.press} <Kbd>⌘K</Kbd> {format(t.toSearch, { count: TOTAL_TOOL_COUNT })}
        </p>
      </div>
    </section>
  )
}
