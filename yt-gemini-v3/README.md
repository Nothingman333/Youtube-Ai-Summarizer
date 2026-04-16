# YouTube AI Summarize Pro v3.0

Gelişmiş YouTube video özetleme Chrome eklentisi. Birden fazla AI platformunu destekler.

## ✨ Yeni Özellikler

### 1. Çoklu AI Desteği
- **Gemini** - Google'ın gelişmiş AI modeli
- **Claude** - Anthropic'in güçlü asistanı
- **ChatGPT** - OpenAI'nin popüler chatbot'u
- **NotebookLM** - Google'ın not alma AI'sı

### 2. Prompt Şablonları
- 📝 **Quick Summary** - Hızlı 3-5 maddelik özet
- 🔍 **Detailed Analysis** - Detaylı analiz ve içgörüler
- ⏱️ **Timestamps & Key Points** - Zaman damgalı anahtar noktalar
- ❓ **Quiz & Questions** - Video içeriğinden quiz oluşturma
- ✏️ **Custom Prompt** - Kendi prompt'unuzu yazın

### 3. Otomatik Transkript Çekme
- YouTube altyazılarını otomatik olarak çeker
- AI'ya transkript ile birlikte gönderir
- Daha doğru ve detaylı özetler

### 4. Ayarlar Paneli
- AI platform tercihi
- Dil seçimi (EN, TR, ES, DE, FR, JA)
- Otomatik transkript açma/kapama
- Stil referansı ekleme
- Geçmiş kaydetme yönetimi

### 5. Geçmiş Yönetimi
- Son 20 özeti kaydeder
- Tıklayarak önceki videolara dönün
- Geçmişi temizleme özelliği

### 6. Gelişmiş Hata Yönetimi
- Kullanıcı dostu bildirimler
- Otomatik yeniden deneme
- Manuel giriş fallback seçenekleri

### 7. Performans İyileştirmeleri
- Optimize edilmiş DOM observer'lar
- Transkript cache sistemi
- Hafifletilmiş event handling

### 8. Ekstra Özellikler
- Responsive tasarım
- Dark mode desteği
- Animasyonlu UI elementleri
- Toast bildirimleri
- Loading göstergeleri

## 🚀 Kurulum

1. Chrome'da `chrome://extensions/` sayfasına gidin
2. Sağ üstte "Developer mode"u açın
3. "Load unpacked" butonuna tıklayın
4. `yt-gemini-v3` klasörünü seçin

## 📖 Kullanım

### YouTube'dan
1. Herhangi bir YouTube videosuna gidin
2. "Summarize" butonuna tıklayın veya dropdown'dan AI seçin
3. Seçilen AI platformu yeni sekmede açılır ve otomatik olarak prompt gönderilir

### Extension Popup'tan
1. Extension ikonuna tıklayın
2. AI platformunu seçin
3. Prompt şablonunu belirleyin
4. Ayarları yapılandırın
5. "Summarize Video" butonuna tıklayın

## 🎯 Prompt Şablonları

### Quick Summary
```
• Ana konu ve önemli noktalar
• Önemli çıkarımlar
• Kısa tut (3-5 madde)
```

### Detailed Analysis
```
• Her bölümün detaylı özeti
• Ana argümanlar ve kanıtlar
• Bağlam ve arka plan bilgisi
• Kritik içgörüler ve sonuçlar
```

### Timestamps & Key Points
```
• Anahtar anları zaman damgalarıyla listele
• Her bölümün kısa açıklaması
• Önemli alıntıları vurgula
• Konu/bölüme göre düzenle
```

### Quiz & Questions
```
• Anahtar kavramları kapsayan 5-10 soru
• Açıklamalı cevap anahtarı dahil
• Çoktan seçmeli ve açık uçlu soru karışımı
• Zorluk seviyeleri: kolay, orta, zor
```

## 🔧 Teknik Detaylar

### Dosya Yapısı
```
yt-gemini-v3/
├── manifest.json        # Eklenti manifestosu
├── background.js        # Service worker
├── popup.html          # Ayarlar popup'ı
├── popup.js            # Popup mantığı
├── content.js          # YouTube content script
├── gemini.js           # Gemini auto-send
├── claude.js           # Claude auto-send
├── chatgpt.js          # ChatGPT auto-send
├── notebooklm.js       # NotebookLM auto-send
├── gemini-style.js     # Stil referansı modülü
├── styles.css          # YouTube stilleri
├── ai-platform.css     # Ortak AI platform stilleri
├── gemini-style.css    # Stil referansı stilleri
└── icon.png            # Eklenti ikonu
```

### İzinler
- `tabs` - Sekme yönetimi
- `activeTab` - Aktif sekmeye erişim
- `storage` - Ayarları kaydetme
- `scripting` - Script injection

## 🐛 Sorun Giderme

### AI platformu açılmıyor
- Popup blokeleyicileri devre dışı bırakın
- İlgili AI platformunda oturum açtığınızdan emin olun

### Transkript çekilemiyor
- Videoda altyazı/caption olduğundan emin olun
- Manuel olarak transcript panelini açmayı deneyin

### Auto-send çalışmıyor
- Sayfayı yenileyin
- AI platformunun tam yüklendiğinden emin olun
- Manuel olarak yapıştırıp gönderin

## 📝 Değişiklik Günlüğü

### v3.0
- ✅ Çoklu AI platform desteği eklendi
- ✅ Prompt şablonları sistemi
- ✅ Otomatik transkript çekme
- ✅ Gelişmiş ayarlar paneli
- ✅ Geçmiş yönetimi
- ✅ Hata yönetimi ve bildirimler
- ✅ Performans iyileştirmeleri
- ✅ Responsive tasarım

### v2.x (Önceki Sürüm)
- Gemini entegrasyonu
- Stil referansı özelliği
- Temel özetleme

## 🤝 Katkıda Bulunma

Önerileriniz için: [GitHub Issues](https://github.com/yourusername/youtube-ai-summarize-pro)

## ☕ Destek

Bu projeyi beğendiyseniz: [Ko-fi](https://ko-fi.com/W7W2DP17Q)

## 📄 Lisans

MIT License
