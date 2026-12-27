import type { NextConfig } from "next";

// Dil önekinden önceki eski adresler. Cloudflare'e statik export ile geçerken
// bunlar public/_redirects dosyasına taşınacak (export modunda redirects çalışmaz).
const oldSlugs = ["base64", "bcrypt-generator", "case-converter", "character-counter", "cidr-calculator", "cron-expression-parser", "cron-generator", "css-minifier", "curl-generator", "date-difference-calculator", "dns-lookup", "hmac-generator", "html-decode", "html-encode", "http-header-viewer", "http-status-code-lookup", "json-diff-viewer", "json-escape", "json-formatter", "json-minifier", "json-schema-validator", "json-to-xml", "json-to-yaml", "json-validator", "jwt-decoder", "jwt-encoder", "jwt-expiry-checker", "md5-generator", "nano-id-generator", "port-number-reference", "regex-cheat-sheet", "regex-generator", "regex-replace-tester", "regex-tester", "remove-duplicate-lines", "rest-request-builder", "reverse-text", "sha1-generator", "sha256-generator", "sha512-generator", "sort-lines", "subnet-calculator", "text-diff", "timestamp-generator", "timezone-converter", "unicode-decode", "unicode-encode", "unix-timestamp-converter", "url-decode", "url-encode", "user-agent-parser", "uuid-generator", "word-counter", "xml-to-json", "yaml-to-json"];

const nextConfig: NextConfig = {
  experimental: { globalNotFound: true },
  // qpdf paketi yalnızca Node'da kullandığı modülleri içe aktarıyor
  turbopack: { resolveAlias: { fs: { browser: "./lib/empty.js" }, path: { browser: "./lib/empty.js" }, module: { browser: "./lib/empty.js" } } },
  async headers() {
    // Servis çalışanının yeni sürümü hemen alınsın
    return [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] }];
  },
  async redirects() {
    return [
      { source: "/", destination: "/en", permanent: false },
      // IP Lookup geçici olarak kapalı
      { source: "/ip-address-lookup", destination: "/en", permanent: false },
      { source: "/:lang/ip-address-lookup", destination: "/:lang", permanent: false },
      { source: "/category/:id", destination: "/en/category/:id", permanent: true },
      ...oldSlugs.map((slug) => ({ source: `/${slug}`, destination: `/en/${slug}`, permanent: true })),
    ];
  },
};

export default nextConfig;
