# Alıyoo ürün ve teklif veri mimarisi

Alıyoo satış veya ödeme yapmaz. Market, elektronik, beyaz eşya, ev yaşam ve sonraki kategorilerdeki ürünleri karşılaştırır; kullanıcıyı ilgili satıcının ürün sayfasına veya desteklenen uygulama derin bağlantısına yönlendirir.

## Katalog modeli

- `Product`: kategori bağımsız ana ürün kaydı ve marka.
- `Variant`: barkod/GTIN, üretici model kodu, kapasite, renk, ölçü ve garanti türü gibi karşılaştırmayı etkileyen varyant.
- `Seller`: zincir market, perakendeci, pazar yeri veya marka mağazası.
- `Offer`: bir varyantın belirli satıcı, kanal ve konumdaki fiyat, stok, kargo, kampanya, garanti ve ürün URL'si.
- `PriceHistory`: değişmiş tekliflerin zaman sıralı, silinmeyen geçmişi.

Market ürünleri öncelikle GTIN/EAN ile; elektronik ve beyaz eşyalar GTIN ile birlikte üretici model koduyla eşleştirilir. Kapasite, renk, garanti veya paket miktarı farklı ürünler aynı karşılaştırma grubuna alınmaz.

## Okuma akışı

1. Mobil istemci `product + variant + seller + location` için API'yi çağırır.
2. API önce `offer:v2:{location}:{seller}:{product}:{variant}` Redis anahtarını okur.
3. Kayıt varsa süre ve kaynak zamanı doğrulanarak hemen döndürülür.
4. Cache miss durumunda kalıcı veritabanı okunur, sonuç rastgele TTL sapmasıyla Redis'e yazılır ve döndürülür.
5. Süresi geçmiş fiyat “güncel” etiketiyle gösterilmez. Kullanıcıya son kontrol zamanı ve fiyatın hangi kanal/konum için geçerli olduğu gösterilir.

## Fiyat yenileme akışı

1. Zamanlanmış worker, satıcı ürün akışı veya sağlayıcı webhook'u kaynağı kontrol eder; yenileme kullanıcı isteğine bırakılmaz.
2. Aynı varyant ve satıcı için paralel yenilemeyi engellemek amacıyla kısa süreli Redis kilidi alınır.
3. Fiyat, kargo, kampanya koşulu, stok, garanti, ürün URL'si ve kaynak güncelleme zamanı normalize edilir.
4. Değer değişmediyse veritabanına yeni fiyat satırı yazılmaz; `sourceCheckedAt` güncellenir ve doğrulanmış değer Redis'ten sunulur.
5. Değer değiştiyse tek veritabanı işlemi içinde güncel kayıt upsert edilir ve fiyat geçmişi eklenir. İşlem başarıyla tamamlandıktan sonra Redis aynı değerle güncellenir.
6. Veritabanı yazımı başarısızsa Redis'e yeni değer yazılmaz. Böylece cache, kalıcı kaynaktan daha ileri bir duruma geçmez.

## Üretim kuralları

- Redis kaynak gerçekliği değildir; kalıcı veritabanı ve değişmez fiyat geçmişi asıl kayıttır.
- Anahtarlar ürün, varyant, satıcı ve konumu içerir. Online, pazar yeri ve fiziksel mağaza fiyatı birbirine karıştırılmaz.
- TTL kategoriye göre ayarlanır: market ve kampanyalı ürünlerde kısa, dayanıklı tüketim ürünlerinde daha uzun; tüm TTL'lere cache stampede önleyici jitter eklenir.
- Yenileme işlemleri idempotent olmalı, dağıtık kilitler token kontrollü bırakılmalı ve retry işlemleri exponential backoff kullanmalıdır.
- Her teklif `sourceCheckedAt`, `sourceUpdatedAt`, `sellerId`, `locationId`, `variantId`, `channel`, `currency`, `shippingPrice`, `warrantyText`, kampanya zamanları ve `productUrl` alanlarını taşır.
- Kaynak kullanım şartları, robots politikası ve satıcı/API sözleşmeleri doğrulanmadan scraping yapılmaz. API ve ürün akışları önceliklidir.
- Satıcı URL'leri sadece izin verilen `https` alan adlarından geçirilir; yönlendirme öncesi allowlist kontrolü yapılır.
- Ölçü birimleri normalize edilerek birim fiyat (`TL/kg`, `TL/L`, `TL/adet`) ayrıca hesaplanır.
- Fiyat değişiminde geçmiş değer silinmez; denetim ve hatalı veri geri alma için sürümlenir.
- İzleme metrikleri: cache hit oranı, cache miss süresi, kaynak gecikmesi, fiyat güncelleme sayısı, başarısız sağlayıcı çağrısı ve stale veri oranı.

## Mobil mağaza hazırlığı

- Tek kod tabanı için React Native + Expo; iOS ve Android'de satıcı uygulama deep-link'i, yoksa HTTPS ürün sayfası kullanılır.
- Lottie yalnızca yükleme, başarılı liste ekleme ve boş durum gibi kısa geri bildirimlerde kullanılır; Reduce Motion tercihi desteklenir.
- App Store / Play Store açıklamalarında Alıyoo'nun satıcı olmadığı; fiyat, stok, kargo, garanti ve teslimatın satıcıya göre değişebileceği açıkça belirtilir.
- Analitik olayları ürün veya kullanıcı kimliğini gereksiz yere toplamadan tasarlanır; konum izni yalnızca yakın mağaza fiyatı için ve kullanıcı talep ettiğinde istenir.
