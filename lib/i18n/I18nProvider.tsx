"use client"

import { createContext, useContext } from "react"
import type { Locale } from "./config"
import type { Dictionary } from "./dictionary"

// İstemci bileşenlerine yalnızca seçili dilin ortak metinleri gönderilir
type I18n = { lang: Locale; ui: Dictionary["ui"]; tools: Dictionary["tools"] }

const I18nContext = createContext<I18n | null>(null)

export function I18nProvider({ children, ...value }: I18n & { children: React.ReactNode }) {
  return <I18nContext value={value}>{children}</I18nContext>
}

export function useI18n(): I18n {
  const value = useContext(I18nContext)
  if (!value) throw new Error("useI18n must be used inside I18nProvider")
  return value
}
