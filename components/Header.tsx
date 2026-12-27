import BrandLogo from "@/components/BrandLogo"
import HeaderSearch from "@/components/HeaderSearch"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { localePath, type Locale } from "@/lib/i18n/config"

export default function Header({ lang }: { lang: Locale }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-6">
        <BrandLogo href={localePath(lang)} />
        <HeaderSearch />
        <LanguageSwitcher />
      </div>
    </header>
  )
}
