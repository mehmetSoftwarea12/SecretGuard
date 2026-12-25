<div align="right">🌐 <a href="README.md">English</a></div>

<div align="center">

# 🛡️ SecretGuard

### Gizli anahtarları ve riskli kodu bulun — kaynak kodunuzu buluta göndermeden.

SecretGuard; kimlik bilgisi sızıntılarını, hassas yapılandırmaları ve yaygın güvenlik risklerini bir depoya ulaşmadan önce tespit etmeye yardımcı olan, yerel öncelikli bir masaüstü tarayıcısıdır.

[![GitHub stars](https://img.shields.io/github/stars/mehmetSoftwarea12/SecretGuard?style=for-the-badge&logo=github)](https://github.com/mehmetSoftwarea12/SecretGuard/stargazers)
![Yerel öncelikli](https://img.shields.io/badge/gizlilik-yerel--öncelikli-0a8f6a?style=for-the-badge)
![Electron](https://img.shields.io/badge/masa%C3%BCst%C3%BC-Electron-47848f?style=for-the-badge&logo=electron)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript)

</div>

## Uygulamadan görüntüler

### Tarama merkezi

Yerel olarak incelemek için dosya veya klasör seçin.

![SecretGuard tarama merkezi](docs/images/scanner-home.png)

### Canlı tarama ilerlemesi

SecretGuard seçilen dosyaları analiz ederken ilerlemeyi ve bulguları takip edin.

![SecretGuard canlı tarama ilerlemesi](docs/images/scan-progress.png)

### Bulgular ve kod bağlamı

Önem derecelerini, önerileri ve kod bağlamını inceleyin. Bu ekran görüntüsündeki hassas örnek değerler ve yerel proje tanımlayıcıları sansürlenmiştir.

![Hassas ayrıntıları sansürlenmiş SecretGuard bulguları ekranı](docs/images/scan-findings-redacted.png)

## Özellikler

- API anahtarları, erişim belirteçleri, özel anahtarlar, veritabanı bağlantıları, sabit kodlanmış kimlik bilgileri ve riskli kod örüntüleri için **38'den fazla tespit kuralı**.
- Bilinen bir anahtar biçimiyle eşleşmeyen, şüpheli derecede rastgele değerleri bulmaya yardımcı **Shannon entropi analizi**.
- JavaScript/TypeScript, Python, PHP, Java/Kotlin, C#, Go, Rust, Ruby, C/C++, Swift, Dart, SQL, shell, PowerShell, Terraform, YAML, JSON, XML, `.env` ve yaygın yapılandırma dosyalarında kaynak taraması.
- Satır çevresindeki kod bağlamı, önem derecesi, maskelenmiş bulgu değeri ve düzeltme önerileriyle **Kod X-Ray**.
- Hassas dosyaların `.gitignore` tarafından korunup korunmadığını denetleyen **depo hijyeni kontrolleri**.
- Bulgunun VS Code'da açılması, yok sayma kuralı eklenmesi veya tespit edilen değerin `.env.example` dosyasına taşınması için **pratik eylemler**.
- Yerel inceleme ve kayıt için **Markdown ve JSON raporları**.
- Bağımlılıkları, derleme çıktılarını, ikili dosyaları ve kaynak olmayan dosyaları atlayan tarama kuralları.

## Önce gizlilik

SecretGuard seçilen dosyaları bilgisayarınızda tarar. Electron masaüstü uygulaması dış ağa giden istekleri engeller; tarama motoru için hesap, API anahtarı veya bulut hizmeti gerekmez.

**Raporları ve ekran görüntülerini paylaşmadan önce gözden geçirin.** Markdown raporları proje adını ve dizin yolunu; bulgular dosya adlarını ve satır numaralarını içerir. Tespit edilen değerler raporlarda maskelenir; ancak uygulamadaki kod görünümü çevre satırları gösterir ve hassas içerik açığa çıkarabilir. Çıktıları yayımlamadan önce kişisel yolları, kimlik bilgilerini, müşteri verilerini ve özel kaynak kodunu sansürleyin.

## Başlarken

### Gereksinimler

- Node.js 20 veya üzeri
- npm

### Masaüstü uygulamasını geliştirme modunda çalıştırma

```powershell
git clone https://github.com/mehmetSoftwarea12/SecretGuard.git
cd SecretGuard
npm install
npm run dev
```

### Kontrolleri çalıştırma ve derleme

```powershell
npm test
npm run lint
npm run build
```

Windows masaüstü kurulum paketi oluşturma:

```powershell
npm run desktop:build
```

Kurulum paketi `release/` klasörüne yazılır.

## Katkıda bulunma

Hata bildirimleri ve öneriler memnuniyetle karşılanır. Henüz lisans eklenmediğinden pull request göndermeden önce değişikliği bir issue ile görüşün. Issue'lara gerçek kimlik bilgileri, kişisel veriler veya sansürlenmemiş tarama raporları eklemeyin; açığa çıkmış olabilecek kimlik bilgilerini iptal edip yenileyin.

## Lisans

Henüz lisans eklenmedi. Bir deponun herkese açık olması, içeriğin yeniden kullanımına otomatik olarak izin vermez; yeniden kullanım veya katkı hakları vermeden önce bir lisans seçin.
