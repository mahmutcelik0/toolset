"use client"

import { useEffect } from "react"

export default function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return
    navigator.serviceWorker.register("/sw.js").catch(() => {})
    navigator.serviceWorker.ready.then(({ active }) => {
      const loaded = performance.getEntriesByType("resource").map((entry) => entry.name)
      active?.postMessage([location.href, ...loaded])
    })
  }, [])
  return null
}
