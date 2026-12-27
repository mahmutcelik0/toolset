"use client"

import { useEffect } from "react"
import { takeText } from "@/lib/handoff"

/** Ana sayfadan taşınan metni aracın ilk giriş alanına yazar; React onChange normal çalışır */
export default function HandoffText() {
  useEffect(() => {
    const value = takeText()
    if (!value) return
    // data-handoff: ilk metin alanı olmayan araçlarda hedefi belirtir
    const field = document.querySelector<HTMLInputElement>("main [data-handoff]") ?? document.querySelector<HTMLTextAreaElement | HTMLInputElement>('main textarea:not([readonly]), main input[type="text"]:not([readonly]), main input:not([type]):not([readonly])')
    if (!field) return
    const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(field, value)
    field.dispatchEvent(new Event("input", { bubbles: true }))
  }, [])
  return null
}
