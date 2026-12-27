// İnternetsiz kullanım: açılan sayfalar ve kullanılan dosyalar bu cihazda saklanır.
// Yalnızca sitenin kendi GET istekleri; kullanıcı dosyaları zaten hiç istek oluşturmaz.
const CACHE = "toolset-v1"
const MAX_ENTRIES = 600

const OFFLINE = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Offline</title>
<body style="background:#04050a;color:#eef;font:16px system-ui;text-align:center;padding:4rem 1rem">
<p>You are offline and this page has not been opened on this device yet.</p>
<p>İnternet yok ve bu sayfa bu cihazda daha önce açılmamış.</p><p><a style="color:#d3f51d" href="javascript:history.back()">←</a></p>`

async function save(request, response) {
  if (!response.ok || response.redirected || response.type !== "basic") return
  const cache = await caches.open(CACHE)
  await cache.put(request, response)
  const keys = await cache.keys()
  // En eski kayıtlar silinir
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES))) await cache.delete(key)
}

self.addEventListener("install", () => self.skipWaiting())

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())
  )
})

// İlk ziyarette, servis çalışanı devreye girmeden yüklenen dosyalar da saklanır
self.addEventListener("message", (event) => {
  if (!Array.isArray(event.data)) return
  event.waitUntil(
    Promise.all(
      event.data.map(async (url) => {
        if (new URL(url, self.location.origin).origin !== self.location.origin) return
        if (await caches.match(url)) return
        await save(url, await fetch(url)).catch(() => {})
      })
    )
  )
})

self.addEventListener("fetch", (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== "GET" || url.origin !== self.location.origin) return
  if (url.pathname.startsWith("/_vercel/") || request.headers.has("RSC")) return

  const refresh = () =>
    fetch(request).then((response) => {
      event.waitUntil(save(request, response.clone()))
      return response
    })

  // Adı içeriğe göre değişen dosyalar: önce önbellek
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(request).then((hit) => hit ?? refresh()))
    return
  }

  // Diğerleri: önce ağ, bağlantı yoksa önbellek
  event.respondWith(
    refresh().catch(async () => {
      const hit = await caches.match(request)
      if (hit) return hit
      if (request.mode === "navigate") return new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } })
      return Response.error()
    })
  )
})
