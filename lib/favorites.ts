"use client"

import { useSyncExternalStore } from "react"

// Favoriler yalnızca ziyaretçinin tarayıcısında tutulur
const KEY = "toolset:favorites"
const listeners = new Set<() => void>()
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: [] }
let memory: string | null = null // depolama kapalıysa sayfa açık kaldığı sürece çalışsın

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return memory
  }
}

function snapshot(): string[] {
  const raw = read()
  if (raw !== cache.raw) {
    let ids: string[] = []
    try {
      const parsed: unknown = JSON.parse(raw ?? "[]")
      if (Array.isArray(parsed)) ids = parsed.filter((v): v is string => typeof v === "string")
    } catch {}
    cache = { raw, ids }
  }
  return cache.ids
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("storage", listener) // diğer sekmeler
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}

export function toggleFavorite(id: string) {
  const ids = snapshot()
  const next = JSON.stringify(ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id])
  memory = next
  try {
    localStorage.setItem(KEY, next)
  } catch {}
  listeners.forEach((l) => l())
}

/** Sunucuda ve ilk çizimde null döner, böylece hydration uyuşmazlığı olmaz. */
export function useFavorites(): string[] | null {
  return useSyncExternalStore(subscribe, snapshot, () => null)
}
