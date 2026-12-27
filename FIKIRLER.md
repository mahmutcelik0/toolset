# Araç fikirleri

İncelenen (27.12.2026): freeconvert.com, convertio.co/tr, ilovepdf.com, smallpdf.com (ana sayfa, araç listesi ve PDF'den Word'e sayfaları).
Sitelere dosya yüklenip dönüştürme kalitesi denenmedi. Arama hacmi ölçülmedi; öncelikler tahmindir.

## Sitelerden çıkan gözlemler

| Site | Öne çıkan | Zayıf yanı (bizim fırsatımız) |
|---|---|---|
| iLovePDF | 30+ PDF aracı, 30+ dil, tek işe odaklı çok sade sayfalar | Araçları sunucu tabanlı; PDF'den Word'e ticari bir motor kullanıyor (Solid Documents) |
| Smallpdf | Araç sayfasında uzun açıklama, adımlar, SSS, yapılandırılmış veri | Dosya sunucuya gidiyor; OCR ücretli (Pro) |
| FreeConvert | Her dönüşüm çifti için ayrı sayfa (webp-to-png, heic-to-jpg …), video ve ses | Dosya yükleniyor, 1 GB sınır ve üyelik teşviki, sayfada çok reklam alanı |
| Convertio | 300+ format, 16 dil, OCR | Dönüşümler bulutta |

**Bizim ayırt edici yanımız:** dosyalar tarayıcıdan çıkmıyor, üyelik ve ücret yok. Başlıklarda ve sayfalarda öne çıkarılmalı.

## İkinci inceleme: tarayıcıda çalışan rakipler (27.12.2026)

Sekiz sitenin ana sayfası açılıp incelendi; araçları tek tek denenmedi. Tablodaki özellikler sitelerin kendi anlatımıdır.

| Site | Öne çıkan | Bizim için ders |
|---|---|---|
| PDF24 | 30+ PDF aracı, 40+ dil, kurulabilir uygulama, reklamlı | Reklamla ücretsiz PDF sitesi mümkün; dil sayısı önemli |
| TinyWow | PDF, görsel, video ve yapay zekâ yazı araçları; çok geniş katalog | Genişlikte yarışmak zor, yapay zekâ araçları maliyetli |
| Squoosh | Tek iş: görsel sıkıştırma; öncesi/sonrası karşılaştırma, yapıştırarak yükleme | Yapıştırma desteği ve yan yana karşılaştırma iyi fikir |
| VERT | Çok sayıda görsel/ses/video/belge biçimi, cihazda işlem, reklamsız, açık kaynak | "Bırak ve dönüştür" sadeliği |
| IT-Tools | 80 civarı geliştirici aracı, açık kaynak, İngilizce ağırlıklı görünüm | Geliştirici tarafındaki en yakın rakip; bcrypt, ULID, RSA, chmod, OTP gibi fikirler |
| BentoPDF | 100+ PDF aracı, çevrimdışı, araç zinciri kurucu, açık kaynak | PDF'te özellik sayısıyla yarışmak gerçekçi değil |
| DuneTools | Cihazda PDF/görsel/video/ses, "0 dosya yüklendi" vurgusu, "100 KB'a sıkıştır" gibi hazır sayfalar, rehber yazıları | Hedef boyutlu ve hazır ölçülü açılış sayfaları arama trafiği getirebilir |
| OmniTools | Görsel, PDF, metin, video, liste, sayı araçları; açık kaynak | Katalog geniş ama sade |

**Sonuç:** "Dosyanız yüklenmez" artık tek başına ayırt edici değil; BentoPDF, DuneTools, VERT, Squoosh ve OmniTools da söylüyor. Ayrışma kullanım kolaylığı, Türkçe ve diğer dillerde düzgün içerik ve geliştirici + dosya araçlarının tek yerde olmasıyla sağlanmalı.

## Bizi öne çıkaracaklar

- ✅ **Akıllı bırakma alanı:** ana sayfaya dosya bırakın, seçin veya yapıştırın ya da metin yazın; uygun araçlar listelenir ve seçilen araç içerik yüklü açılır. İncelenen ana sayfalarda metnin türünü (JSON, JWT, SQL, CSV…) tanıyan bir giriş görmedim.
- ✅ Toplu görsel dönüştürme ve ZIP indirme.
- ✅ Çevrimdışı çalışma (açılmış sayfalar) ve uygulama olarak kurulum.
- ✅ İşlem sonrası "sonraki adım" (ör. görselden PDF → sıkıştır).
- ✅ Hedef boyutlu sayfalar ("görseli 100 KB'a sıkıştır").
- ⬜ Daha çok dil.

## Yapılabilecekler (ücretsiz, tarayıcıda)

Durum (27.12.2026): 1–14 arasındaki araçlar, favicon, renk seçici, GIF ve birim dönüştürücü uygulandı (133 araç). Kalanlar: Markdown/HTML→PDF, PDF kırpma ve video/ses.

### 1. Öncelikli: kolay, altyapısı hazır

| # | Araç | Not | Efor |
|---|---|---|---|
| 1 | ✅ JPG/PNG → PDF | `pdf-lib` var | Küçük |
| 2 | ✅ PDF → JPG/PNG | `pdfjs` var; çok sayfa için ZIP | Küçük |
| 3 | ✅ (tek sayfa; çift başına sayfalar kaldı) Görsel dönüştürücü: WEBP→PNG/JPG, PNG↔JPG, JFIF→PNG, SVG→PNG | Tek bileşen, her çift için ayrı sayfa (SEO) | Küçük |
| 4 | PDF sayfa düzenle / döndür / sayfa sil / sayfa çıkar | Birleştirme ve ayırma kodu kullanılır | Orta |
| 5 | PDF'e sayfa numarası ve filigran | `pdf-lib` | Küçük |
| 6 | "PDF İmzala" sayfası | Düzenleyicide özellik hazır, ayrı açılış sayfası | Küçük |
| 7 | Görsel kırpma, döndürme, aynalama | Canvas | Orta |
| 8 | HEIC → JPG (iPhone fotoğrafları) | Kütüphane ve lisansı incelenmeli | Orta |

### 2. İkinci dalga

| # | Araç | Not | Efor |
|---|---|---|---|
| 9 | OCR: görselden ve taranmış PDF'den metin | `tesseract.js`, Türkçe destekli; dil verisi iner, yavaş olabilir | Orta–büyük |
| 10 | PDF parola koyma / kaldırma (parola bilinerek) | `pdf-lib` yapamaz; qpdf WebAssembly gerekir | Orta |
| 11 | PDF karşılaştırma, PDF → metin/Markdown, PDF'ten görsel çıkarma, PDF kırpma | Mevcut fark ve metin kodu kullanılır | Orta |
| 12 | Excel ↔ CSV/JSON, Markdown → HTML/PDF | Ek kütüphane | Orta |
| 13 | ZIP oluşturma ve açma | Küçük kütüphane | Küçük |
| 14 | Favicon üretici, görselden renk seçici, GIF yapıcı, birim dönüştürücü | | Küçük–orta |

### 3. Ağır (sonra karar verilmeli)

Video ve ses (MP4→MP3, video→GIF, kesme, sıkıştırma): `ffmpeg.wasm` ile yapılabilir ama ilk açılışta yaklaşık 30 MB indirir, telefonda yavaştır ve Cloudflare'in 25 MB dosya sınırını aşar (dosyanın başka yerde barındırılması gerekir).

## Önerilmeyenler

Word/Excel/PowerPoint ↔ PDF (yüksek sadakatle), düzeni koruyan PDF→Word, PDF onarma, PDF/A, e-kitap dönüşümleri, web adresinden PDF, yapay zekâ özetleme/çeviri. Sunucu, ticari motor veya ücretli API ister.

## Kullanım kolaylığı fikirleri

- ✅ (dönüştürücüde) Toplu dosya işleme ve sonuçları ZIP olarak indirme (görsel araçları).
- ✅ İşlem bitince sonraki adımı önerme ("şimdi sıkıştır").
- ✅ (ana sayfada) Dosyayı sayfanın herhangi bir yerine bırakabilme.
- Dosya araçlarında "dosyanız yüklenmez" ifadesini yükleme kutusunun içinde gösterme.
- Daha çok dil (rakipler 16–30+ dilde).
