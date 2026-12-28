# toolsetapp — Proje İnceleme ve Yol Haritası

Son güncelleme: 2026-12-27

**Hedef:** Yarım kalan online araç sitesini tamamlayıp reklam geliri elde etmek.

## 1. Genel bakış

| Konu | Durum |
|---|---|
| Alan adı | toolsetapp.com (Cloudflare'den alındı; `www` adresine 308 ile yönleniyor) |
| Barındırma | Şu an Vercel; reklam açılmadan önce Cloudflare'e taşınacak |
| Teknoloji | Next.js 16.2.9, React 19, TypeScript, Tailwind 4, shadcn/ui (Base UI) |
| Ölçüm | Vercel Analytics, Speed Insights |
| Backend | Yok; tüm sayfalar statik, araçlar tarayıcıda çalışıyor |
| Build | ✅ Başarılı (80 araç sayfası, en + tr), TypeScript hatasız |
| Lint | ⚠️ 11 hata, 25 uyarı |

### Klasör yapısı

```
app/[lang]/<arac>/page.tsx   Her aracın sayfası (tüm diller için tek dosya)
app/[lang]/category/[id]     Kategori sayfaları
components/<grup>/           Araçların asıl kodu
components/ToolLayout        Ortak araç sayfası (reklam alanları + ilgili araçlar)
lib/tools.ts                 Araç kayıt defteri (metin içermez)
lib/pages.ts                 Sayfa adresi -> araç kimliği
lib/i18n/config.ts           Dil listesi
lib/i18n/locales/<dil>/      Tüm metinler: ui, tools, pages, components (.json)
```

### Yeni dil ekleme

1. `lib/i18n/locales/en` klasörünü `locales/<kod>` olarak kopyala ve değerleri çevir (anahtarları değiştirme).
2. `lib/i18n/config.ts` içine bir satır ekle (ad + `ltr`/`rtl`).
3. `npm run i18n:check` ile eksikleri gör. Eksik anahtar İngilizce görünür.

Menü, sitemap, hreflang ve sayfalar otomatik oluşur.

### Yeni araç ekleme

1. `components/<grup>/AracAdi.tsx` yaz; metinleri `t` prop'uyla al.
2. Metinleri her dilin `components.json`, `pages.json` dosyasına ekle.
3. `lib/pages.ts` ve `app/[lang]/<arac>/page.tsx` ekle (örnek: `json-formatter`).
4. `lib/tools.ts` kaydına `href` ekle; ad ve açıklama `tools.json` dosyasında.

> Not: `AGENTS.md` uyarınca kod yazmadan önce `node_modules/next/dist/docs/` okunmalı.

## 2. Araç durumu

80 araç sayfası yayında, "Coming Soon" araç kalmadı. IP Lookup kapalı; AI araçları listeden çıkarıldı (ücretli API istenmiyor). Liste: `lib/pages.ts`.

## 3. Tespit edilen sorunlar

`[x]` = kodda düzeltildi (henüz deploy edilmedi). Maddeler ilk incelemedeki durumu anlatır.

### 🔴 Kritik — yayın ve reklam onayını engelliyor

- [ ] **Canlı site eski.** `/` 200 dönüyor, `/cidr-calculator` 404. Yerelde son eklenen network/API/time dosyaları commit edilmemiş.
- [ ] **Yasal sayfalar yok.** Footer'daki `/about`, `/contact`, `/privacy`, `/terms` 404. AdSense için gizlilik politikası zorunlu.
- [x] **Sitemap yok.** `/sitemap.xml` 404; `public/robots.txt` hâlâ `yourdomain.com` yazıyor.
- [x] **Canonical adresleri yanlış.**
  - Hepsi `www`'siz; site `www`'ye yönleniyor.
  - `json-formatter` canonical'ı ana sayfayı gösteriyor (sayfa indekslenmeyebilir).
  - `base64`, `css-minifier`, `regex-tester` sayfalarında canonical yok.
- [ ] **AdSense entegrasyonu eksik.**
  - AdSense script'i hiç yüklenmiyor, `adsbygoogle.push` çağrısı yok.
  - `NEXT_PUBLIC_ADSENSE_ID` boş.
  - `public/ads.txt` yok.
  - Canlıya çıkarsa ziyaretçi "ADVERTISEMENT 2" yer tutucusu görür.
  - Slot numaraları uydurma (`1234567890`, `0987654321`).
- [ ] **Güvenlik açıkları.** `npm audit`: 22 açık (2 kritik). `next` 16.2.9 kritik (16.5.3'e güncellenebilir); `js-yaml` ve `fast-xml-parser` yüksek.

### 🟠 Önemli — bozuk veya yanıltıcı

- [ ] **IP Address Lookup kapatıldı (27.12.2026).** Geri açmak için: `lib/tools.ts` içindeki yorum satırları, `lib/pages.ts` kaydı, sayfa dosyası; `next.config.ts` yönlendirmesi silinecek. Neden: `http://ip-api.com` HTTPS sitede engellenir. Ayrıca ücretsiz planı ticari kullanıma kapalı; reklamlı sitede başka servis veya ücretli plan gerekir.
- [ ] **HTTP Header Viewer ve REST Request Builder** tarayıcıdan istek atıyor. CORS yüzünden çoğu adres başarısız olur, başlıkların da yalnızca bir kısmı okunabilir. Çözüm: sunucu tarafı proxy (SSRF koruması ve hız sınırı şart).
- [x] **Abartılı sayılar.** "500+ araç" yazıyor, gerçekte 57. Kategori kartlarındaki sayılar da uydurma (ör. PDF: 40, gerçekte 0).
- [ ] **Boş kategoriler.** PDF, Image, Converters, SEO, AI sayfalarında tek çalışan araç yok.
- [ ] **"Files stay in your browser" iddiası** IP/DNS sorgularında tam doğru değil (dış servise gidiyor).
- [x] **UUID üretici** `Math.random` kullanıyor; `crypto.randomUUID()` olmalı.

### 🟡 İyileştirme

- [x] **Araç içleri çevrildi** (27.12.2026, 52 araç). Metinler `lib/i18n/locales/<dil>/components.json` içinde.
- [ ] **İçerik zayıf.** Araç sayfalarında açıklama metni, kullanım örneği, SSS yok. SEO ve AdSense onayı için gerekli.
- [ ] Lint sorunları (11 hata, 25 uyarı).
- [ ] Mobilde header'da arama gizli.
- [ ] Open Graph görseli, JSON-LD yapılandırılmış veri yok.
- [ ] `README.md` varsayılan Next.js şablonu.
- [x] `.idea/` `.gitignore`'a eklendi.

## 4. Yol haritası

### Faz 1 — Yayına hazır hale getir
1. Commit edilmemiş işi commit'le.
2. Bağımlılıkları güncelle.
3. Dil kararını ver (bkz. bölüm 5).
4. Canonical, sitemap (`app/sitemap.ts`), robots (`app/robots.ts`) düzelt.
5. Privacy, Terms, About, Contact sayfalarını ekle.
6. Araç sayılarını gerçek veriden hesapla; boş kategorileri gizle.
7. IP Lookup, Header Viewer, REST Builder'ı düzelt.
8. Deploy et.

### Faz 2 — SEO ve içerik
1. Her araca özgün açıklama, örnek ve SSS ekle.
2. Google Search Console'a sitemap gönder (doğrulama dosyası mevcut).
3. Open Graph ve JSON-LD ekle.

### Faz 3 — Cloudflare'e taşıma ve reklam
Taşıma, site nihai hale geldiğinde ve reklam açılmadan **önce** yapılacak (Vercel Hobby planı reklama izin vermiyor).
1. `next.config.ts` içine `output: "export"` ekle, build'i dene.
2. Vercel Analytics ve Speed Insights'ı kaldır (istenirse Cloudflare Web Analytics).
3. Repoyu Cloudflare'e bağla, alan adını yeni siteye yönlendir (`www` tercihi korunacak; `lib/site.ts`).
4. Vercel projesini kapat.
5. AdSense başvurusu yap.
6. Script, `ads.txt`, gerçek slot ID'leri ekle.
7. AB/İngiltere ziyaretçileri için Google onaylı çerez izni (CMP) kur.
8. Reklam alanlarına sabit yükseklik ver (layout kayması olmasın).

### Faz 4 — Büyüme
Arama hacmi yüksek araçlar: Password Generator, QR üretici/okuyucu, Image Compressor/Resizer, PDF Merge/Split/Compress, CSV↔JSON. Hepsi tarayıcıda yapılabilir, sunucu maliyeti yok.

**Beklenti:** Reklam geliri trafiğe bağlı. Geliştirici araçlarında rekabet yüksek ve reklam engelleyici kullanımı yaygın; ilk aylarda gelir çok düşük olur.

## 5. Açık kararlar

- [x] Site çok dilli olacak (şimdilik en + tr, ileride 10–20 dil).
- [ ] Sırada hangi diller eklenecek? (Araç içleri çevrildikten sonra)
- [x] Tema: gece siyahı `#04050A`, kobalt `#0245CA`, neon yeşil `#D3F51D` (yalnızca koyu).
- [ ] AI araçları yapılacak mı? (API maliyeti)
- [x] Barındırma: Cloudflare (ücretsiz plan).

## 6. Çalışma günlüğü

- **2026-12-26:** İlk repo incelemesi yapıldı, bu dosya oluşturuldu.
- **2026-12-26:** Canonical adresleri, `sitemap.ts`, `robots.ts`, gerçek araç sayıları, boş kategorilerin gizlenmesi ve UUID üretimi düzeltildi. Build ve TypeScript başarılı; lint hataları duruyor. Commit/deploy yapılmadı.
- **2026-12-26:** Çok dilli yapı kuruldu (`/en`, `/tr`; eski adresler `/en/...` adresine yönleniyor). Yerel sunucuda doğrulandı, görsel kontrol yapılmadı. Cloudflare'e statik export sırasında `next.config.ts` yönlendirmeleri `public/_redirects` dosyasına taşınmalı.
- **2026-12-26:** `shadcn/ui` skill'leri eklendi (`.claude/skills/`). Arayüz işlerinde bu skill kullanılacak. Projede henüz `shadcn init` çalıştırılmadı (`components.json` yok).
- **2026-12-26:** Yeni tema ve tasarım. Ortak arayüz shadcn bileşenleriyle yeniden yazıldı; araç içleri yalnızca yeni renk değişkenlerine taşındı (hâlâ kendi `<button>`/`<textarea>` öğelerini kullanıyor, çeviri sırasında shadcn'e geçirilecek). Reklam alanları yayıncı kimliği yokken artık gizli. Chrome'da arama, ⌘K, dil menüsü ve 59 İngilizce sayfa konsol hatasız denendi.

## 7. Tasarım kuralları

- Renkler yalnızca `app/globals.css` değişkenlerinden (`bg-card`, `text-primary` vb.); sabit renk yazma.
- Neon yeşil: ana eylem (üstünde siyah yazı). Kobalt: vurgu yüzeyi (üstünde beyaz yazı); siyah zeminde yazı rengi yapma.
- Başlıklar `font-heading` (Bricolage Grotesque), gövde Geist.
- **2026-12-26:** Araçların içi shadcn bileşenlerine geçirildi (buton, panel, alanlar, onay ve seçim kutusu, bildirim). Özel 404 sayfası eklendi, yasal sayfalar yazılana kadar footer bağlantıları kaldırıldı. "Favorilerim" bölümü eklendi (`lib/favorites.ts`, tarayıcıda `localStorage`). Gizlilik politikasında bu yerel saklamadan söz edilmeli.

## 8. Geliştirici araçları incelemesi (27.12.2026)

Bulgular ve uygulama durumu [ROADMAP.md](ROADMAP.md) dosyasında tutulur.

- Düzeltilen hesaplama mantığı `lib/` altında (`jwt`, `escape`, `date`, `cron`, `ip`, `diff`, `text`, `css`); testler `npm test`.
- Araç metni kuralı: örnek veriler her dilde İngilizce; arayüz ve durum mesajları `lib/i18n/locales/*/components.json` içinden,
  sayfadan `t` prop'u ile gelir (örnek: `components/json/`).
- **27.12.2026:** IP Lookup kapatıldı; Encode, JWT ve Hash araçlarının metinleri `components.json`'a taşındı, örnekler İngilizce oldu.
- **27.12.2026:** Regex ve Metin araçları da çeviri dosyasına taşındı (34/52). Kalan: Tarih/saat, API, Ağ, Diğer.
- **27.12.2026:** Tarih/saat ve API araçları çevrildi (45/52). Ay/gün adları, göreli süre ve süre birimleri `Intl` ile üretiliyor (`lib/date.ts`; her dil dosyasında `time.dateLocale` anahtarı gerekir).
- **27.12.2026:** Ağ ve kalan araçlar da çevrildi; çeviri aşaması bitti (52/52).
- **27.12.2026:** `.claude/skills/` `.gitignore`'a eklendi. Tüm iş `i18n-ve-tasarim` dalında commit'lendi (`77c8f16`). Push GitHub kimlik hatası yüzünden yapılamadı.

## 9. Yapılan değişiklikler (26–27.12.2026)

Dal: `i18n-ve-tasarim`. `main` değişmedi, hiçbir şey deploy edilmedi.

### Çok dilli yapı
- Tüm sayfalar `/en` ve `/tr` altında; eski adresler `/en/...` adresine yönleniyor (`next.config.ts`).
- Metinler `lib/i18n/locales/<dil>/` altında (`ui`, `tools`, `pages`, `components`). Eksik anahtar İngilizce görünür; `npm run i18n:check`.
- 52 aracın arayüz ve durum mesajları çeviri dosyalarında; örnek veriler İngilizce.
- Ay/gün adları, göreli süreler ve süre birimleri `Intl` ile üretiliyor.

### Tasarım ve arayüz
- Yeni koyu tema (`#04050A`, `#0245CA`, `#D3F51D`), shadcn/ui bileşenleri.
- "Favorilerim" bölümü ve araç kartlarında yıldız (tarayıcıda `localStorage`).
- Özel 404 sayfası; yazılmamış yasal sayfaların footer bağlantıları kaldırıldı.
- Reklam alanları yayıncı kimliği yokken gizli.

### SEO
- `app/sitemap.ts` ve `app/robots.ts` eklendi (`public/robots.txt` silindi), canonical adresleri düzeltildi.
- Araç sayıları gerçek veriden hesaplanıyor, boş kategoriler gizli.

### Hata düzeltmeleri
- JWT imzası, JSON escape, tarih ve saat dilimi hesapları, cron çözümleme, regex donmaları, CIDR/subnet, XML↔JSON, CSS küçültme, metin araçları (Unicode/emoji) ve diğerleri. Tam liste [ROADMAP.md](ROADMAP.md) bölüm 1'de.
- Hesaplama mantığı `lib/` altına taşındı; birim testleri `npm test`.

### Kapatılan
- IP Address Lookup (geçici; bkz. bölüm 3).

### Kalan işler
Yasal sayfalar, güvenlik güncellemeleri, lint, HTTP Header Viewer / REST Builder için proxy, SEO metinleri, Cloudflare'e taşıma ve reklam.

## 10. Yeni geliştirici araçları (27.12.2026)

- 13 yeni sayfa: SQL biçimlendirici/küçültücü, HTML-CSS-JS biçimlendiriciler, JS ve HTML küçültücü, Lorem Ipsum, sahte veri, rastgele metin, şifre, QR üretici ve okuyucu. Geliştirici kategorisinde bekleyen araç kalmadı.
- Kütüphaneler: `sql-formatter`, `js-beautify`, `terser`, `qrcode`, `jsqr` (hepsi dinamik `import()` ile).
- Mantık: `lib/code.ts`, `lib/random.ts`, `lib/lorem.ts`, `lib/fake.ts`; testler `tests/newtools.test.mjs`.
- Ortak bileşen: `components/format/CodeTransform.tsx` (7 araç).
- `main` dalına birleştirildi, canlıda.

## 11. PDF, görsel, dönüştürücü ve SEO araçları (27.12.2026)

- 9 yeni sayfa: CSV↔JSON, görsel sıkıştırma, WebP çevirme, boyutlandırma, PDF birleştirme ve ayırma, meta etiket ve sitemap üretici. Dosyalar sunucuya yüklenmez.
- Mantık: `lib/csv.ts`, `lib/range.ts`, `lib/seo.ts`; testler `tests/convert.test.mjs`. Yeni kütüphane: `pdf-lib` (dinamik `import()`).
- Ortak parçalar `components/common/shared.tsx` içine taşındı (`FileDrop` eklendi).
- Sonradan eklendi: PDF sıkıştırma ve PDF'den Word'e (yalnızca metin). `pdfjs-dist` ve `docx` kullanır; `scripts/copy-pdfjs.mjs` pdfjs dosyalarını `public/pdfjs` altına kopyalar (`predev`/`prebuild`).
- Karar: ücretli araç olmayacak; AI araçları `lib/tools.ts` içinde yorum satırında. Sayfası olmayan araç kalmadı.
- `main` dalına birleştirildi, canlıda.

## 12. QR üretici ve Özel Araçlar (27.12.2026)

- QR üretici artık içerik türü seçtiriyor: bağlantı, metin, Wi-Fi, e-posta, telefon, SMS, kişi kartı. Mantık `lib/qr.ts`, test `tests/qr.test.mjs`.
- Ana sayfada "Özel Araçlar" bölümü var. Yeni araç öne çıkarmak için `lib/tools.ts` içindeki `specialTools` listesine kimliğini ekle.
- ESLint `public/pdfjs` klasörünü yok sayıyor.
- QR kod PDF olarak da indirilir (`lib/qrPdf.ts`: A4 ortasında 10 cm, vektörel).
- QR okuyucu hatası düzeltildi: büyük görsellerde kod bulunamıyordu; artık birkaç boyutta deneniyor.

## 13. PDF düzenleyici (27.12.2026)

- `/pdf-editor`: metin, imza, görsel ekleme; sayfa döndürme ve silme. Özel Araçlar bölümünde.
- Mevcut yazı değiştirilmez (kullanıcı kararı: basit olsun, üstünü kapatıp yazma da olmasın).
- Eklenen metin görsel olarak gömülür (her dil çalışır, ama seçilemez). Sayfa sıralama yok. Mantık `lib/pdfEdit.ts`.
- İmza görselden de yüklenebilir; kâğıt zemini isteğe bağlı temizlenir (`removeBackground`).
- PDF birleştirmede sayfa önizlemeleri var; sayfalar sürüklenerek veya oklarla sıralanır, tek tek çıkarılabilir (`components/pdf/PdfMerge.tsx`, `lib/pdfMerge.ts`). Ayırma aracı `PdfSplit.tsx`.

## 14. SEO incelemesi (27.12.2026)

Aksiyon listesi ve durumları `ROADMAP.md` bölüm 8'de. Özet: teknik temel sağlam; eksik olanlar araç sayfası içerikleri, paylaşım görseli, yapılandırılmış veri ve yasal sayfalar.
Bölüm 3'teki "canlı site eski", "boş kategoriler" ve "abartılı sayılar" maddeleri artık geçerli değil.

Uygulanan (`seo-iyilestirme` dalı): A1–A7 teknik düzeltmeler ve 80 aracın tamamına iki dilde "nasıl kullanılır" + sık sorulan sorular (`locales/<dil>/content.json`, `components/ToolContent.tsx`). Araç davranışı değişirse bu metinler de güncellenmeli.

## 15. Akıllı bırakma alanı ve yeni dosya araçları (27.12.2026)

Dal: `seo-iyilestirme` (commit edilmedi). Rakip incelemesi `FIKIRLER.md` dosyasında.

- Ana sayfada akıllı bırakma alanı (`components/home/SmartDrop.tsx`): dosya veya metne uyan araçları önerir (`lib/detect.ts`), seçilen araca içeriği taşır (`lib/handoff.ts`, yalnızca tarayıcı belleği).
- Aktarım: dosyalar `FileDrop` / `useHandoffFiles` ile, metin `components/HandoffText.tsx` ile ilk giriş alanına yazılır. İlk alan hedef değilse `data-handoff` işareti konur (zaman damgası aracı).
- Yeni araçlar: Görselden PDF, PDF'ten Görsel, Görsel Dönüştürücü (iki dil, SEO metinleri ve SSS dahil). ZIP için kütüphane eklenmedi (`lib/zip.ts`).
- Yeni bir dosya/metin aracı eklenince `lib/detect.ts` güncellenmeli.

Doğrulama (bölüm 16 öncesi): 28 birim testi, çeviri denetimi, derleme; headless Chrome'da aktarım ve yeni araç senaryoları, eski 29 senaryo ve 83 sayfalık tarama hatasız. Safari ve gerçek telefonda denenmedi.

## 16. Rakiplerdeki araçlar, hazır boyut sayfaları ve internetsiz kullanım (27.12.2026)

Dal: `seo-iyilestirme` (commit edilmedi). Araç sayısı 83 → 123. Kod ve metinler bize ait; rakiplerden yalnızca hangi işlerin sunulduğu alındı.

- Yeni 40 araç tek rotadan sunulur: `app/[lang]/[tool]/page.tsx`, liste `lib/extra.ts`.
  - Geliştirici (17): slug, ikili, NATO, Roma rakamı, sayı tabanı, renk, URL çözümleyici, chmod, Basic Auth, metin şifreleme, Markdown→HTML (`marked` eklendi), OTP, ULID, token, MAC, port, RSA.
  - Dosya (3): dosya özeti, ZIP oluşturma, ZIP açma.
  - Görsel (14): kırpma, döndürme, filigran, birleştirme, Base64, renk seçici, favicon, 100/200/500 KB sıkıştırma, PNG↔JPG, WebP→JPG/PNG.
  - PDF (6): döndürme, sayfa silme, sayfa numarası, filigran, metin çıkarma, imzalama (PDF düzenleyiciyi kullanır).
- Yeni araç eklemek: `lib/extra.ts`, `lib/tools.ts`, `lib/pages.ts` ve dil dosyaları (`components`, `tools`, `pages`, `content`).
- İnternetsiz kullanım: `public/sw.js`, `components/OfflineSupport.tsx`; dil başına kurulum bilgisi `app/[lang]/manifest.webmanifest`. Yalnızca **daha önce açılmış** sayfalar çalışır; PDF gibi sonradan yüklenen kütüphaneler için araç bir kez internet varken kullanılmalı. Sorun çıkarsa `sw.js` içindeki `CACHE` adı artırılır. Cloudflare'e geçerken `sw.js` için önbellek başlığı `_headers` dosyasına taşınmalı.
- Ana sayfada "Yeni eklenenler" sekiz araçlık seçkidir (`latestIds`, `lib/tools.ts`).

Alınmayanlar: yapay zekâ araçları, sunucu/ücretli motor isteyenler (yüksek sadakatli Office dönüşümleri, web sayfasından PDF), video ve ses (ffmpeg yaklaşık 30 MB), OCR, PDF parola, HEIC, bcrypt dışı ağır kripto araçları.

Doğrulama: 33 birim testi, çeviri denetimi, derleme; headless Chrome'da 40 aracın işlevi, aktarım ve eski senaryolar, 123 sayfalık tarama, internetsiz kullanım. Safari, gerçek telefon ve uygulama olarak kurulum denenmedi.

## 17. Güvenlik güncellemesi, sonraki adım önerisi ve on araç (27.12.2026)

Dal: `seo-iyilestirme` (commit edilmedi). Araç sayısı 123 → 133.

Güvenlik:
- `next` ve `eslint-config-next` 16.5.3 (kritik açık kapandı).
- `pdfjs-dist` 5.5.207'ye sabitlendi (6.x daha yeni Node istiyor; 5.6–6.1 arası sürümlerde kötü niyetli PDF ile kod çalıştırma açığı var). Sürümü yükseltirken `npm audit` denetlenmeli.
- `npm audit fix` uygulandı. Kalan 4 orta seviye uyarı `js-beautify` alt bağımlılıklarında; düzeltmesi sürüm düşürmeyi gerektiriyor.
- `package.json` içinde `overrides.magic-string`: yerel Node 22.8 yeni ESM sürümünü yükleyemiyor. Node 22.12+ kullanılınca kaldırılabilir.

Yeni:
- Sonraki adım önerisi: bir araç dosya indirince, o dosyayla açılabilecek araçlar listelenir (`components/NextStep.tsx`, `lib/download.ts`).
- Araçlar: birim dönüştürücü, HEIC→JPG, Excel→CSV, CSV→Excel, GIF yapıcı, PDF'ten görsel çıkarma, PDF karşılaştırma, PDF parola koyma/kaldırma, OCR (Türkçe ve İngilizce).
- Motorlar kendi sitemizden sunulur: `scripts/copy-vendor.mjs` → `public/vendor` (~17 MB, git dışında). OCR dili eklemek için `@tesseract.js-data/<dil>` kurulup betiğe yazılır.
- `heic-to` kütüphanesi LGPL-3.0 lisanslı (diğerleri MIT, Apache veya ISC).

Doğrulama: 34 birim testi, çeviri denetimi, derleme; headless Chrome'da on aracın senaryoları, önceki testler ve 133 sayfalık tarama. OCR yalnızca düz, net test görselleriyle denendi; HEIC, Mac'te üretilen bir örnekle denendi (gerçek iPhone fotoğrafıyla değil). Safari ve telefon denenmedi.

## 18. Yasal ve kurumsal sayfalar (27.12.2026)

`/about`, `/contact`, `/privacy`, `/terms` (iki dil); metinler `locales/<dil>/legal.json`, bileşen `components/InfoPage.tsx`, adres `lib/site.ts` içinde (`toolsetappcom@gmail.com`). Alt bilgide ve site haritasında bağlantıları var.

Gizlilik metni şunlara dayanıyor; bunlar değişirse metin güncellenmeli: Vercel Analytics ve Speed Insights, favoriler (localStorage), servis çalışanı önbelleği, DNS sorgulama (Google DNS), HTTP başlık görüntüleyici ve REST aracı. Reklam açılmadan önce reklam bölümü güncellenmeli ve AEA/İngiltere ziyaretçileri için onay ekranı eklenmeli. Cloudflare'e geçişte barındırma ve istatistik bölümü değişecek. Metinler hukuki danışmanlık alınmadan yazıldı.

## 19. Kategori menüsü ve grup sayfaları (27.12.2026)

- Her sayfada üstte kategori çubuğu (`components/CategoryNav.tsx`); Geliştirici üzerine gelince grup paneli açılır, telefonda çubuk yana kayar. Sol menü eklenmedi (araçların genişliğini yememek için).
- Ana sayfada kategoriler küçük kartlar, geliştirici grupları üçer araç bağlantısıyla ayrı kartlar.
- Her geliştirici grubunun sayfası var: `/category/developer/<grup>` (`app/[lang]/category/[id]/[group]/page.tsx`), site haritasında ve araç kırıntısında. Başlık ve açıklamalar `ui.json > groupPages`.
- Grup listesi `developerGroups` (`lib/tools.ts`); yeni grup eklenince `ui.json` içinde `groups` ve `groupPages` girdisi gerekir.

## 20. Ana sayfada 3D dosyalar (27 Aralık 2026)

Arama alanının iki yanında süzülen 3D dosyalar: dönünce hedef biçimi gösteren kartlar (PDF→DOCX, XML→JSON, HEIC→JPG, JPG→PNG, CSV→XLSX), makasla kesilen PDF, açılan ZIP destesi, dönen QR ve JSON küpleri. Her biri ilgili araca gider.

- Dosyalar: `components/home/FloatingFiles.tsx` ve `FloatingFiles.module.css`
- Kendi tasarımımız; yalnızca CSS, ek kütüphane ve dış görsel yok
- 1024 px altında görünmez; 1280 px altında küpler ve ZIP gizlenir
- "Hareketi azalt" ayarında sabit durur; ekran okuyucudan ve Tab sırasından gizli

**Düzeltme:** Geliştirici menüsü, imleç panele inerken kapanıyordu. Düğme ile panel arasındaki boşluk kaldırıldı ve kapanışa 0,3 saniye gecikme eklendi (`components/CategoryNav.tsx`).

**Güncelleme:** 3D dosyalar artık telefonda da görünüyor (başlığın üstünde beş dosya). Dil menüsüne SVG bayraklar eklendi (`components/Flag.tsx`; yeni dil için `lib/i18n/config.ts` içinde `flag` alanı).

## 21. Dokuz yeni dil (27 Aralık 2026)

es, fr, de, it, nl, ru, zh (Basitleştirilmiş), zh-hk (Geleneksel, Hong Kong), ja eklendi; toplam 11 dil, 1727 sayfa. Çeviriler yapay zekâ ile yapıldı, ana dili konuşan biri kontrol etmedi.

- Ekvador ve Singapur için ayrı (kopya) sayfa yok: `lib/i18n/config.ts` içindeki `hreflang` listesiyle es, en ve zh sayfaları bu ülkeleri de hedefler
- Kontroller: çeviri anahtarları tam; her dilde tek h1, benzersiz başlık/açıklama, uzunluk sınırları, canonical ve hreflang (Çince/Japoncada daha kısa sınır)
- Yeni araç eklerken metinler artık 11 dilde yazılmalı; eksik kalan İngilizce görünür
- Cloudflare'e statik taşımada dosya sayısı sınırı (ücretsiz planda 20.000) kontrol edilmeli

**Sabit metin düzeltmesi:** Bazı bileşenlerde etiketler çeviri dosyasından değil koddan geliyordu (JWT, hash, ağ, API, zaman, regex, metin araçları, bildirim etiketleri; REST ve cURL'de Türkçe kalmış kelimeler). Hepsi 11 dilin sözlüğüne taşındı. `npm run i18n:check` koda gömülü metni **yakalamaz**; yeni araçta görünen her yazı `t.` üzerinden gelmeli. Bilerek İngilizce kalanlar: marka/protokol adları, HTTP durum adları, örnek veriler, tarayıcının kendi JSON hata mesajları.

## 22. Word'den PDF'e (28 Aralık 2026)

`/word-to-pdf`, ana sayfada "Özel Araçlar" altında. 11 dilde.

- `.docx` dosyası `docx-preview` (ücretsiz, Apache-2.0) ile tarayıcıda gösterilir; "PDF olarak kaydet" tarayıcının yazdırma penceresini açar. Dosya sunucuya gitmez, PDF'teki yazılar seçilebilir kalır
- Belge, betik çalıştırmayan ayrı bir çerçevede (`sandbox`) gösterilir
- Sınırlar: eski `.doc` desteklenmez; cihazda olmayan yazı tipleri ve karmaşık düzenler (metin kutusu, yüzen görsel) Word'den farklı çıkabilir
- `lib/docxLayout.ts`: kütüphanenin eksiklerini giderir (yatay/dikey bölüm sonu, her sayfada üst/alt bilgi, varsayılan kenar boşluğu). Sayfa numarası "1 / 2" biçiminde yazdırma kuralıyla eklenir; Chrome/Edge dışında görünmeyebilir
- Gerçek yazdırma penceresi telefonda ve Safari'de denenmedi

## 23. Cloudflare hazırlığı (28 Aralık 2026, `cloudflare` dalı)

Site tamamen statik (`output: "export"`, çıktı `out/`, yaklaşık 9.100 dosya; ücretsiz plan sınırı 20.000).

- `wrangler.jsonc`: Cloudflare Workers, yalnızca statik dosya
- `public/_redirects` (eski `next.config.ts` yönlendirmeleri), `public/_headers`
- Vercel Analytics ve Speed Insights kaldırıldı; gizlilik metni güncellendi. Cloudflare panelinde Web Analytics **kapalı** tutulmalı, açılırsa gizlilik metni değişmeli
- Yerel deneme: `npm run build && npm run preview`
- Derleme komutu `npm run build`, yayın komutu `npx wrangler deploy`
- **Geçiş tamamlanmadan `main`'e birleştirme:** Vercel'deki yönlendirmeler bozulur
- Yeni dil eklerken dosya sayısı artar (dil başına yaklaşık 800)
