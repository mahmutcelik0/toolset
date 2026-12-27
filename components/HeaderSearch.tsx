"use client"

import { Search } from "lucide-react"
import { OPEN_SEARCH_EVENT } from "@/components/CommandPalette"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { format } from "@/lib/i18n/format"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { TOTAL_TOOL_COUNT } from "@/lib/tools"

export default function HeaderSearch() {
  const { ui } = useI18n()
  const label = format(ui.searchCount, { count: TOTAL_TOOL_COUNT })

  return (
    <Button
      variant="outline"
      size="lg"
      aria-label={label}
      onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
      className="ml-auto justify-start text-muted-foreground sm:w-72"
    >
      <Search data-icon="inline-start" />
      <span className="hidden flex-1 truncate text-left sm:inline">{label}</span>
      <Kbd className="hidden md:inline-flex">⌘K</Kbd>
    </Button>
  )
}
