"use client"

import { useEffect, useState } from "react"
import ToolSearch from "@/components/ToolSearch"
import { CommandDialog } from "@/components/ui/command"
import { useI18n } from "@/lib/i18n/I18nProvider"

export const OPEN_SEARCH_EVENT = "toolset:open-search"

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  const { ui } = useI18n()

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    const onOpen = () => setOpen(true)

    window.addEventListener("keydown", onKeyDown)
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen)
    }
  }, [])

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title={ui.search} description={ui.searchTools} className="sm:max-w-lg">
      <ToolSearch variant="palette" onSelect={() => setOpen(false)} />
    </CommandDialog>
  )
}
