# Başlangıç

## [ueberblick] Knipsrunde ne yapar?
Misafirler bir QR kodu okutur, adını yazar ve fotoğraf çeker. Tüm görüntüler kendi sunucundaki ortak albümde toplanır, istersen canlı olarak ekranda görünür. Kimsenin uygulamaya veya hesaba ihtiyacı yoktur.

Yönetim bölümü Almanca ve İngilizcedir. Rehberli turlar sana Türkçe yol gösterir.

## [einrichtung] İlk kurulum
1. Ev ağında `http://<sunucu-IP>:8430/admin` adresini aç, bir kullanıcı adı ve parola belirle. Home Assistant’ta Knipsrunde’yi kenar çubuğundan aç, oturumun hemen açılır.
2. Asistan seni ad, erişim, passkey, koruma ve yasal metinler boyunca yönlendirir. Her adımı atlayabilirsin.
3. İlk kutlamanı planla.

> Knipsrunde’yi internete açmadan önce parolayı belirle. Yönlendiricide 8430 portunu asla açma.

## [ablauf] Kutlamadan önce ve sonra
- **Bir hafta önce:** kutlamayı planla, erişimi ayarla, davetiyeyi gönder.
- **Bir gün önce:** kendi telefonunla dene, televizyonu bağla, kartları yazdır.
- **Sonra:** bekleyen görüntüleri onayla, filmi oluştur, orijinalleri indir ve sakla.

# Proje hakkında

## [projekt] Nasıl başladı?
**Noel arifesi ve bir fikrim var.** Her kutlamada fotoğraf çekilir, sonra hepsi telefonlara dağılıp kalır. Ya misafirler yalnızca bir QR kodu okutsa ve görüntüler hemen televizyonda belirse? Uygulama mağazası, hesap ve yabancı bulut olmadan, evdeki kendi sunucunda.

Kodu elle yazmadım. Bir yapay zekâya yazdım. İlk isteğim, düzeltilmiş ve çevrilmiş hâliyle şuydu:

> “Bana misafirlerin akıllı telefonlarıyla (iOS ve Android) fotoğraf ve video çekebileceği, bunların sonra uygulamada bir araya getirileceği bir web uygulaması yapabilir misin? Yönetici bir slayt gösterisini ayarlayabilsin ve örneğin AirPlay ile televizyona aktarabilsin. Etkinlik planlayabilsin, misafirler görüntülere sonradan da erişebilsin. Misafirleri görevlerle biraz oyalamak da mümkün olsun.”

Sonra denedim ve hep daha fazlasını istedim. Buna vibe coding deniyor.

**GitHub’daki proje:** kaynak kodu, yeni sürümler, hata ve fikir bildirimi: https://github.com/fol83/knipsrunde

## [hinweise] Bilmen gerekenler
- **Özel proje:** Bu bir hobi. Arkasında şirket, müşteri hizmeti veya söz verilmiş güncelleme yok.
- **Yapay zekâ yazdı:** Kodun, metinlerin ve çevirilerin büyük bölümü yapay zekâdan geliyor. Uygulama test ediliyor, ancak güvenliğini bağımsız kimse incelemedi.
- **Garanti yok:** Yasa başka bir şey öngörmedikçe kullanım kendi sorumluluğundadır. Görüntülerini yedekle ve her şeyi kutlamadan önce dene.
- **Ücretsiz:** Reklam yok, geliştiriciye hiçbir şey gönderilmez.

## [lizenzen] Lisanslar
Knipsrunde, GNU AGPL-3.0 lisanslı özgür bir yazılımdır. Kullanabilir, değiştirebilir ve paylaşabilirsin. Değiştirilmiş bir sürümü ağ üzerinden sunarsan kullanıcılarına kaynak kodunu vermen gerekir.

Başkalarına ait bileşenler kendi lisanslarını korur. Tam liste, Knipsrunde adresinin sonuna `/ueber` ekleyince açılır.

# Misafirler için

## [gast-start] Katıl
1. Davetiyedeki QR kodunu okut veya bağlantıyı aç.
2. Adını ve gerekiyorsa parola sözcüğünü yaz.
3. Uygulamada fotoğraf çek veya galerinden görüntü seç.

**Yalnızca bir elin mi boş?** Kamera düğmesine dokun ve “Başparmak için düğmeler” altında Sol veya Sağ’ı seç. “Orta” seçiliyken kamera düğmesi çubuğun ortasında durur. Bu ayar menüde de var ve yalnızca dik tutulan kendi telefonunda geçerlidir.

**Bildirimler?** Uygulama ilk seferde görevler ve kutlama hakkında sana haber verip veremeyeceğini sorar. Bunu menüden istediğin zaman değiştirebilirsin. iPhone’da sayfanın önce ana ekranda olması gerekir.

**Sayfa açılmıyor mu?** Kutlamanın Wi-Fi ağını sor ve mobil veriyi kısa süre kapat.

![Ad ve parola sözcüğüyle katılma](bilder/en/g-mitmachen.webp)
![Ortak galeri](bilder/en/g-galerie.webp)
![Sol başparmak için düğmeler](bilder/en/g-daumen.webp)
![Metin ekle ve paylaş](bilder/en/g-teilen.webp)

## [gast-bilder] Görüntülerin
Yalnızca izin veren kişileri çek, çocuklarda ebeveynlere sor. Onaylanan görüntülerini tüm misafirler görür, ekranda da. Kendi görüntülerini büyük görünümde istediğin zaman silebilirsin.

**Mobil veri:** Wi-Fi yoksa uygulama seni uyarır ve 50 MB’tan büyük yüklemelerden önce sorar.

Bir görüntüde varsın ve bunu istemiyor musun? Doğrudan söyle veya ev sahibinden silmesini iste.

## [gast-wieder] Sonra geri dön
**Başka bir dil mi?** Uygulama cihazının dilini kullanır. Menüden, katılırken ve yardımın üst kısmından başka bir dil seçebilirsin.

Aynı telefonda bağlantı yeterlidir. Sayfayı menüden ana ekrana ekle, uygulama gibi açılır. Başka bir cihaz için menüde kişisel bağlantın var. Onu kimseyle paylaşma.
