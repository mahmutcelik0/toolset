"use client"

import { Star } from "lucide-react"
import ToolGrid from "@/components/ToolGrid"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty"
import { useFavorites } from "@/lib/favorites"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { availableTools } from "@/lib/tools"

export default function MyFavorites() {
  const { lang, ui, tools } = useI18n()
  const ids = useFavorites()
  if (ids === null) return null

  const favorites = ids.flatMap((id) => availableTools.find((t) => t.id === id) ?? [])

  return (
    <section className="mx-auto w-full max-w-6xl px-6 pt-10">
      <h2 className="mb-5 font-heading text-2xl font-bold tracking-tight">{ui.myFavorites}</h2>
      {favorites.length > 0 ? (
        <ToolGrid tools={favorites} lang={lang} dict={{ ui, tools }} />
      ) : (
        <Empty className="border border-dashed py-6">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Star />
            </EmptyMedia>
            <EmptyDescription>{ui.favoritesEmpty}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  )
}
