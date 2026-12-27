import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { groupIcons } from "@/components/ToolIcon"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { activeCategories, developerGroups } from "@/lib/tools"

const link = "flex items-center gap-1 rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-muted-foreground no-underline hover:bg-muted hover:text-foreground"

export default function CategoryNav({ lang, ui }: { lang: Locale; ui: Dictionary["ui"] }) {
  const names = ui.navNames as Record<string, string>

  return (
    <nav aria-label={ui.categoriesHeading} className="relative mx-auto max-w-6xl px-3">
      {/* Telefonda yana kaydırılır; geniş ekranda açılır menü kırpılmasın */}
      <ul className="flex items-center gap-1 overflow-x-auto pb-1.5 md:overflow-visible md:pb-0">
        {activeCategories.map((cat) => (
          // Alt boşluk li içinde: imleç panele inerken menünün dışına çıkmaz. Kapanış gecikmesi çapraz harekete pay bırakır
          // Açılır panel fare üzerindeyken ya da klavyeyle odaklanınca görünür; bağlantılar HTML'de hep vardır
          <li key={cat.id} className={cat.id === "developer" ? "group/dev md:pb-1.5" : "md:pb-1.5"}>
            <Link href={localePath(lang, `/category/${cat.id}`)} className={link}>
              {names[cat.id] ?? ui.categories[cat.id].name}
              {cat.id === "developer" && <ChevronDown className="hidden size-3.5 md:block" aria-hidden="true" />}
            </Link>
            {cat.id === "developer" && (
              <div className="absolute top-full left-3 z-50 hidden pt-1 md:invisible md:block md:transition-[visibility] md:delay-300 md:group-hover/dev:visible md:group-hover/dev:delay-0 md:group-has-[:focus-visible]/dev:visible md:group-has-[:focus-visible]/dev:delay-0">
                <ul className="grid w-[42rem] grid-cols-3 gap-1 rounded-xl border bg-popover p-2 shadow-lg">
                  {developerGroups.map(({ id, tools }) => {
                    const Icon = groupIcons[id]
                    return (
                      <li key={id}>
                        <Link href={localePath(lang, `/category/developer/${id}`)} className={link}>
                          <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="truncate">{ui.groups[id]}</span>
                          <span className="ml-auto text-xs">{tools.length}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
