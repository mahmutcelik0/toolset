"use client"

import { Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toggleFavorite, useFavorites } from "@/lib/favorites"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { cn } from "@/lib/utils"

export default function FavoriteButton({ toolId, className }: { toolId: string; className?: string }) {
  const { ui } = useI18n()
  const active = useFavorites()?.includes(toolId) ?? false
  const label = active ? ui.removeFavorite : ui.addFavorite

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={() => toggleFavorite(toolId)}
      className={cn(active ? "text-primary" : "text-muted-foreground", className)}
    >
      <Star className={cn(active && "fill-current")} />
    </Button>
  )
}
