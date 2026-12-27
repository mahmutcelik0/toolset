import type { Metadata } from "next"
import Link from "next/link"
import { Geist } from "next/font/google"
import { buttonVariants } from "@/components/ui/button"
import { defaultLocale, localePath } from "@/lib/i18n/config"
import "./globals.css"

// Kök layout app/[lang] altında olduğu için eşleşmeyen adresler bu sayfayı kullanır
const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })

export const metadata: Metadata = { title: "404 — Page not found | toolsetapp" }

export default function GlobalNotFound() {
  return (
    <html lang={defaultLocale} className={`dark ${geist.variable}`}>
      {/* suppressHydrationWarning: tarayıcı eklentileri body'ye özellik ekleyebiliyor */}
      <body suppressHydrationWarning className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center antialiased">
        <p className="text-6xl font-extrabold text-primary">404</p>
        <h1 className="text-xl font-semibold">Page not found</h1>
        <Link href={localePath(defaultLocale)} className={buttonVariants({ size: "lg" })}>
          Go to home page
        </Link>
      </body>
    </html>
  )
}
