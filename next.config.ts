import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Site tamamen statik dosya olarak yayınlanır (Cloudflare).
  // Yönlendirmeler public/_redirects, başlıklar public/_headers dosyasında.
  output: "export",
  experimental: { globalNotFound: true },
  // qpdf paketi yalnızca Node'da kullandığı modülleri içe aktarıyor
  turbopack: { resolveAlias: { fs: { browser: "./lib/empty.js" }, path: { browser: "./lib/empty.js" }, module: { browser: "./lib/empty.js" } } },
};

export default nextConfig;
