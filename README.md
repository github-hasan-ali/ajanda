# Ajanda

Kareli not ajandası. Telefona ve bilgisayara uygulama gibi kurulur, internetsiz de açılır. Gün, hafta, ay ve yıl sayfaları, tarihsiz defter sayfaları, kalemle yazma, ayraç, yapılacak kutuları, arama, A4 yazdırma ve yedek var.

**Notların bu depoda durmaz.** Yazdıkların kendi cihazında kalır. İstersen kendi Firebase projenle ya da kendi özel GitHub deponla telefon ve bilgisayarını eşitlersin.

## Kullanmak

Ajandanın adresini telefonda ya da bilgisayarda aç, **Ayarlar** sayfasındaki adımla kur. Kopyalamak gerekmez.

## Cihazlarını eşitle (isteğe bağlı)

**Kendi Firebase'inle** (ücretsiz planda 1 GB):

1. [Firebase konsolunda](https://console.firebase.google.com/) yeni proje aç.
2. **Authentication** bölümünde **Email/Password** girişini aç. **Users** sekmesinden kendine bir e-posta ve parola ekle.
3. **Realtime Database** oluştur. **Rules** sekmesine [firebase-kurallari.json](firebase-kurallari.json) içeriğini yapıştırıp yayınla. Bu kurallarla notlarını yalnızca sen okuyabilirsin.
4. Proje ayarlarında bir **Web** uygulaması ekle, çıkan `firebaseConfig` kodunu kopyala.
5. Ajandada **Ayarlar** sayfasına kodu, e-postanı ve parolanı gir. Öbür cihazlarda yalnızca bu adımı yap.

**Kendi özel GitHub deponla:** adımlar **Ayarlar** sayfasında, **GitHub ile bağlan** başlığında.

## Kendi GitHub'ında ayrı bir kopya

1. **Use this template**, sonra **Create a new repository** de. Adı `ajanda` olsun, görünürlüğü **Public** kalsın. Ücretsiz GitHub hesabında Pages özel depodan yayın yapmıyor. Depoda yalnızca boş ajanda var.
2. **Settings**, **Pages** bölümünde **Branch** için `main` seç, **Save** de.
3. Bir iki dakika sonra ajandan `https://KULLANICIADIN.github.io/ajanda/` adresinde açılır.

## Google Drive düğmesini açmak (yayınlayan için)

Google Cloud'da bir **Web application** OAuth istemcisi aç. **Authorized redirect URIs** alanına ajandanın tam adresini yaz, `drive.appdata` iznini ekle, Drive API'yi etkinleştir. İstemci kimliğini `ayar.js` dosyasına yaz. Boş kalırsa düğme görünmez.

## Bilmen gerekenler

- Satırın solundaki boşluğa dokununca başına kutu gelir, bir daha dokununca işaretlenir.
- Kalemle çizilen sayfa, ilk çizildiği cihazdaki düzenini korur. Küçük ekranda bütün sayfa sığacak kadar küçülür.
- Aramada el yazısı bulunmaz.
- Tarayıcı verilerini silersen eşitlenmemiş notlar da silinir. **Ayarlar**dan arada bir yedek al.
- Aynı gün iki cihazda birden değişirse iki yazı alt alta konur, hiçbiri silinmez.
- Dinî bayramlar ve kandiller yalnızca 2027 için işli. Öbür yıllarda tarihi değişmeyen günler görünür.

Yazı tipi: [Figtree](https://github.com/google/fonts/tree/main/ofl/figtree), SIL Open Font License.
