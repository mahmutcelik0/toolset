"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Languages } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { localeConfig, locales } from "@/lib/i18n/config"
import { useI18n } from "@/lib/i18n/I18nProvider"

export default function LanguageSwitcher() {
  const { lang, ui } = useI18n()
  const pathname = usePathname()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="lg" aria-label={ui.language} />}>
        <Languages data-icon="inline-start" />
        <span className="uppercase">{lang}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          {locales.map((l) => (
            <DropdownMenuItem
              key={l}
              render={<Link href={pathname.replace(/^\/[^/]+/, `/${l}`)} hrefLang={l} lang={l} />}
              className={l === lang ? "text-primary" : undefined}
            >
              {localeConfig[l].name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
