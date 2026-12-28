"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import Flag from "@/components/Flag"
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
        <Flag code={localeConfig[lang].flag} />
        <span className="uppercase">{lang}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          {locales.map((l) => (
            <DropdownMenuItem
              key={l}
              render={<Link href={pathname.replace(/^\/[^/]+/, `/${l}`)} hrefLang={localeConfig[l].hreflang[0]} lang={localeConfig[l].hreflang[0]} />}
              className={l === lang ? "text-primary" : undefined}
            >
              <Flag code={localeConfig[l].flag} />
              {localeConfig[l].name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
