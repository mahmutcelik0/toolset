import Link from "next/link"
import { activeCategories, TOTAL_TOOL_COUNT } from "@/lib/tools"
import BrandLogo from "@/components/BrandLogo"
import { localePath, type Locale } from "@/lib/i18n/config"
import type { Dictionary } from "@/lib/i18n/dictionary"
import { format } from "@/lib/i18n/format"

export default function Footer({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.ui

  return (
    <footer className="mt-auto border-t bg-card">
      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-10">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-4">{t.toolsHeading}</h3>
            <ul className="space-y-2.5">
              {activeCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={localePath(lang, `/category/${cat.id}`)}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors no-underline"
                  >
                    {t.categories[cat.id].name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo linked={false} size="md" />
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} toolsetapp · {format(t.footerCount, { count: TOTAL_TOOL_COUNT })}
          </p>
        </div>
      </div>
    </footer>
  )
}
