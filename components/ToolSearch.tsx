"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { ToolIcon } from "@/components/ToolIcon"
import { localePath } from "@/lib/i18n/config"
import { format } from "@/lib/i18n/format"
import { useI18n } from "@/lib/i18n/I18nProvider"
import { availableTools, searchTools, TOTAL_TOOL_COUNT } from "@/lib/tools"
import { cn } from "@/lib/utils"

/** "palette": Cmd+K penceresi. "hero": ana sayfadaki, yazınca açılan arama. */
export default function ToolSearch({ variant, onSelect }: { variant: "hero" | "palette"; onSelect?: () => void }) {
  const [query, setQuery] = useState("")
  const [focused, setFocused] = useState(false)
  const router = useRouter()
  const { lang, ui, tools: texts } = useI18n()
  const hero = variant === "hero"

  const results = query.trim() ? searchTools(query, texts, lang, 8) : hero ? [] : availableTools.slice(0, 8)
  const open = hero ? focused && query.trim().length > 0 : true

  return (
    <Command
      shouldFilter={false}
      label={ui.search}
      className={cn(hero && "relative h-auto overflow-visible bg-transparent p-0 text-left")}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <div className={cn(hero && "rounded-2xl border border-input bg-card p-1 pb-2 focus-within:border-primary [&_[data-slot=input-group]]:border-0 [&_[data-slot=input-group]]:bg-transparent [&_input]:text-base")}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder={hero ? format(ui.searchCount, { count: TOTAL_TOOL_COUNT }) : ui.searchTools}
        />
      </div>
      <CommandList
        label={ui.suggestions}
        onMouseDown={(e) => e.preventDefault()}
        className={cn(hero && "absolute inset-x-0 top-full z-20 mt-2 max-h-80 rounded-xl border bg-popover shadow-2xl", !open && "hidden")}
      >
        <CommandEmpty>{format(ui.noResults, { query })}</CommandEmpty>
        <CommandGroup>
          {results.map((tool) => {
            const text = texts[tool.id as keyof typeof texts]
            return (
              <CommandItem
                key={tool.id}
                value={tool.id}
                disabled={!tool.href}
                onSelect={() => {
                  if (!tool.href) return
                  router.push(localePath(lang, tool.href))
                  setQuery("")
                  onSelect?.()
                }}
                className="gap-3 py-2"
              >
                <ToolIcon tool={tool} className="size-4 text-primary" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{text.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{text.description}</span>
                </span>
                {!tool.href && <Badge variant="outline">{ui.soon}</Badge>}
              </CommandItem>
            )
          })}
        </CommandGroup>
      </CommandList>
    </Command>
  )
}
