# Yol haritası ve uygulama durumu

Son güncelleme: 27.12.2026 · İşaretler: ✅ uygulandı · ⬜ uygulanmadı · ➖ gerek yok
"Uygulandı" denen hata düzeltmeleri production build üzerinde tarayıcıda denendi.

## Aşamalar

| # | Aşama | Durum |
|---|---|---|
| 1 | Araçlardaki çalışma hataları | ✅ (dış servis / karar gerektiren 3 madde hariç) |
| 2 | Araçların çok dilli hale getirilmesi, İngilizce örnekler | ✅ 52 / 52 araç (IP Lookup kapalı, kapsam dışı) |
| 3 | Eksik 14 geliştirici aracı | ✅ (13 sayfa; SQL Beautifier, Formatter ile aynı sayfa) |
| 4 | Yasal sayfalar (Privacy, Terms, About, Contact) | ⬜ |
| 5 | Güvenlik güncellemeleri ve lint temizliği | ⬜ |
| 6 | SEO ve içerik | ⬜ |
| 7 | Cloudflare'e taşıma, ardından reklam | ⬜ |

## 1. Çalışma hataları

| Araç | Sorun | Durum |
|---|---|---|
| JWT Encoder | Bozuk imza | ✅ |
| JWT Encoder | HS384/HS512 yerine hep SHA-256 | ✅ |
| JSON Escape | Escape/unescape yapmıyordu | ✅ |
| Date Difference | Ters tarihlerde yanlış sonuç; varsayılan saat UTC'ye kayıyordu | ✅ |
| Timezone Converter | Kaynak saat dilimi yok sayılıyordu | ✅ |
| Unix Timestamp | Canlı mod yazılanı eziyordu; göreli süre birimsizdi | ✅ |
| Timestamp Generator | Saat dilimi Unix değerini değiştiriyordu | ✅ |
| Text Diff | Araya satır eklenince sonrası değişmiş görünüyordu | ✅ |
| Cron Parser | `*/0` donması, liste/aralık, gün VEYA haftanın günü | ✅ |
| Regex Replace / Generator | Boş eşleşmede donma | ✅ |
| Regex Replace | Metin HTML olarak basılıyordu; örnek yanlıştı | ✅ |
| CIDR / Subnet | `/0`, `/31`, `/32`, alt ağ sayısı, netmask doğrulama | ✅ |
| User Agent Parser | iPhone "macOS", Android "Linux" | ✅ |
| XML to JSON | Bozuk XML kabul ediliyordu; `rol` özel durumu | ✅ |
| JSON to XML | Kök dizide geçersiz XML | ✅ |
| CSS Minifier | `calc()` ve ` :hover` bozuluyordu | ✅ |
| DNS Lookup | "ALL" yalnızca A getiriyordu | ✅ |
| Sort Lines, Remove Duplicates, Subnet, Nano ID, cURL | Seçenek geç veya hiç uygulanmıyordu | ✅ |
| HTML Decode | Birçok entity çözülmüyordu | ✅ |
| Case Converter, Word/Character Counter | Latin/Türkçe dışı harfler bozuluyordu | ✅ |
| Reverse Text | Emoji bozuluyordu | ✅ |
| REST Builder | Geçersiz URL hatası yakalanmıyordu | ✅ |
| UUID Generator | Bilgi kutusu "kriptografik olmayan" diyordu (üretim güvenli) | ✅ |
| IP Lookup | `http://` API https sitede engellenir | ➖ araç geçici olarak kapatıldı (geri açmak için yeni API sağlayıcısı gerekir) |
| HTTP Header Viewer | CORS yüzünden çoğu siteyi okuyamaz | ⬜ sunucu tarafı proxy gerekir (Cloudflare aşaması) |
| REST Builder | CORS kısıtı | ⬜ aynı proxy |

## 2. Dil ve örnek veriler

| Grup | Araç | Metinler çeviri dosyasında | İngilizce örnek |
|---|---|---|---|
| JSON | JSON Formatter | ✅ | ✅ |
| JSON | JSON Minifier | ✅ | ✅ |
| JSON | JSON Validator | ✅ | ✅ |
| JSON | JSON Escape | ✅ | ✅ |
| JSON | YAML to JSON | ✅ | ✅ |
| JSON | JSON to YAML | ✅ | ✅ |
| JSON | JSON to XML | ✅ | ✅ |
| JSON | XML to JSON | ✅ | ✅ |
| JSON | JSON Diff Viewer | ✅ | ✅ |
| JSON | JSON Schema Validator | ✅ | ✅ |
| Encode | Base64 | ✅ | ✅ |
| Encode | URL Encode/Decode | ✅ | ✅ |
| Encode | HTML Encode/Decode | ✅ | ✅ |
| Encode | Unicode Encode/Decode | ✅ | ✅ |
| JWT | JWT Decoder | ✅ | ✅ |
| JWT | JWT Encoder | ✅ | ✅ |
| JWT | JWT Expiry Checker | ✅ | ✅ |
| Hash | MD5 | ✅ | ✅ |
| Hash | SHA-1 | ✅ | ✅ |
| Hash | SHA-256 | ✅ | ✅ |
| Hash | SHA-512 | ✅ | ✅ |
| Hash | Bcrypt | ✅ | ✅ |
| Hash | HMAC | ✅ | ✅ |
| Regex | Regex Tester | ✅ | ✅ |
| Regex | Regex Cheat Sheet | ✅ | ➖ |
| Regex | Regex Generator | ✅ | ✅ |
| Regex | Regex Replace Tester | ✅ | ✅ |
| Metin | Case Converter | ✅ | ✅ |
| Metin | Remove Duplicate Lines | ✅ | ✅ |
| Metin | Sort Lines | ✅ | ✅ |
| Metin | Reverse Text | ✅ | ✅ |
| Metin | Text Diff | ✅ | ✅ |
| Metin | Word Counter | ✅ | ✅ |
| Metin | Character Counter | ✅ | ✅ |
| Tarih/saat | Unix Timestamp | ✅ | ✅ |
| Tarih/saat | Timestamp Generator | ✅ | ✅ |
| Tarih/saat | Timezone Converter | ✅ | ✅ |
| Tarih/saat | Date Difference | ✅ | ✅ |
| Tarih/saat | Cron Parser | ✅ | ✅ |
| Tarih/saat | Cron Generator | ✅ | ✅ |
| API | HTTP Header Viewer | ✅ | ✅ |
| API | User Agent Parser | ✅ | ✅ |
| API | cURL Generator | ✅ | ✅ |
| API | REST Request Builder | ✅ | ✅ |
| API | HTTP Status Code Lookup | ✅ | ➖ |
| Ağ | IP Lookup (kapalı) | ➖ | ➖ |
| Ağ | CIDR Calculator | ✅ | ✅ |
| Ağ | Subnet Calculator | ✅ | ✅ |
| Ağ | DNS Lookup | ✅ | ✅ |
| Ağ | Port Number Reference | ✅ | ➖ |
| Diğer | UUID Generator | ✅ | ➖ |
| Diğer | Nano ID Generator | ✅ | ➖ |
| Diğer | CSS Minifier | ✅ | ✅ |

Tamamlandı (27.12.2026). Yeni araç eklerken metinler `components.json` içine yazılmalı.

## 3. Geliştirici araçları (tamamlandı, 27.12.2026)

| Araç | Adres | Durum |
|---|---|---|
| SQL Formatter / Beautifier | `/sql-formatter` | ✅ |
| SQL Minifier | `/sql-minifier` | ✅ |
| HTML Formatter | `/html-formatter` | ✅ |
| CSS Formatter | `/css-formatter` | ✅ |
| JS Formatter | `/js-formatter` | ✅ |
| JS Minifier | `/js-minifier` | ✅ |
| HTML Minifier | `/html-minifier` | ✅ |
| Lorem Ipsum | `/lorem-ipsum` | ✅ |
| Fake Data | `/fake-data` | ✅ |
| Random String | `/random-string` | ✅ |
| Password Generator | `/password-generator` | ✅ |
| QR Generator | `/qr-generator` | ✅ |
| QR Reader | `/qr-reader` (görselden; kamera ile tarama yok) | ✅ |

Hepsi iki dilli, tarayıcıda çalışır. Ağır kütüphaneler yalnızca kullanılınca indirilir.

## 3b. PDF, görsel, dönüştürücü ve SEO araçları (tamamlandı, 27.12.2026)

| Araç | Adres | Durum |
|---|---|---|
| CSV → JSON | `/csv-to-json` | ✅ |
| JSON → CSV | `/json-to-csv` | ✅ |
| Görsel sıkıştırma | `/image-compressor` | ✅ |
| WebP dönüştürücü | `/webp-converter` | ✅ |
| Görsel boyutlandırma | `/image-resizer` | ✅ |
| PDF birleştirme | `/pdf-merger` | ✅ |
| PDF ayırma | `/pdf-splitter` | ✅ |
| Meta etiket üretici | `/meta-tag-generator` | ✅ |
| Sitemap üretici | `/sitemap-generator` | ✅ |
| PDF sıkıştırma | `/pdf-compressor` | ✅ (metni koru / görsele çevir) |
| PDF'den Word'e | `/pdf-to-word` | ✅ (yalnızca metin; düzen ve görsel yok, taranmış PDF okunmaz) |

Listeden çıkarılanlar: yapay zekâ araçları (ücretli API gerektiriyor, ücretli araç istenmiyor).

## 4–7. Proje genelindeki diğer işler

| İş | Durum |
|---|---|
| Privacy (localStorage favorileri anlatılmalı), Terms, About, Contact | ⬜ |
| `npm audit` açıkları (Next.js güncellemesi dahil) | ⬜ |
| Kalan lint sorunları (11 hata, 25 uyarı) | ⬜ |
| SEO metinleri, araç açıklama içerikleri | ⬜ |
| `output: "export"`, yönlendirmeler, CMP, ads.txt, AdSense | ⬜ |
