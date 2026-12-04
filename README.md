# Multichat Overlay

Twitch ve Kick chat'ini yayında tek bir katmanda gösterir. Sunucu yok, kurulum yok: ayar sayfası bir link üretir, link OBS ya da Streamlabs'e tarayıcı kaynağı olarak eklenir.

**Ayar sayfası:** https://bthnorhan.github.io/multichat-overlay/

## Kullanım

1. Ayar sayfasını aç, Twitch ve/veya Kick kanal adını yaz. Tek platform da olur; boş bırakılan platforma bağlanılmaz.
2. Görünümü ayarla. Sağdaki önizleme gerçek chat'e bağlanır ve her değişikliği anında gösterir.
3. "OBS linkini kopyala" de ve linki kaynağa ekle:
   - **OBS:** Kaynaklar → + → Tarayıcı (Browser) → URL
   - **Streamlabs Desktop:** Kaynaklar (Sources) → + → Tarayıcı Kaynağı (Browser Source) → Kaynak Ekle (Add Source) → URL

Bütün ayarlar linkin içinde durur. Bir ayarı değiştirince link de değişir; kaynaktaki URL'yi yenisiyle değiştirmek gerekir.

## Ayarlar

| Sekme | Ayarlar |
| --- | --- |
| Kanallar | Twitch kanalı, Kick kanalı (chat numarası kendiliğinden bulunur) |
| Genel | Font (listeden ya da adını yazarak herhangi bir Google Fonts fontu), boyut, yazı rengi, tüm isimlere tek renk, yazı dış çizgisi, sayfa arkaplanı (varsayılan şeffaf) |
| Kutu | Baloncuk tipi (kutu, tam genişlik, konuşma balonu, isim üstte, yan çizgi, kutusuz), kutu rengi ve opaklığı, köşe yuvarlaklığı, kenarlık kalınlığı ve rengi, iç boşluk, mesajlar arası boşluk |
| Mesajlar | Platform ikonu, rozetler, 7TV ve BTTV emote'ları (varsayılan kapalı), kaybolma süresi, en fazla mesaj, chat genişliği |
| Animasyon | Giriş ve çıkış animasyonu |

Moderatörün sildiği mesajlar ve banlanan ya da timeout yiyen kullanıcının mesajları katmandan da kalkar.

## Nasıl çalışır

Her şey tarayıcıda çalışır ve chat yalnızca okunur; giriş, token ya da hesap bağlantısı yoktur.

| Ne | Nereden |
| --- | --- |
| Twitch chat | Twitch'in IRC WebSocket'i, anonim bağlantı |
| Kick chat | Kick'in kendi sitesinin kullandığı Pusher bağlantısı (resmi bir API değil) |
| Twitch rozet görselleri | `api.ivr.fi` |
| Kick abone rozetleri | Kick'in kanal bilgisi (`kick.com/api/v2/channels/<kanal>`) |
| 7TV ve BTTV emote'ları | `7tv.io`, `api.betterttv.net` |
| Fontlar | Google Fonts |

Rozet ve emote servislerinden biri cevap vermezse chat çalışmaya devam eder; rozetler yerleşik sade ikonlara, emote'lar yazıya döner.

### Kick anahtarı

Kick, chat bağlantısının anahtarını ara sıra değiştirir. `.github/workflows/kick-key.yml` her gün Kick'e güncel anahtarı sorar ve değiştiyse `kick.json` dosyasını günceller. Katman bu dosyayı her bağlantı denemesinde yeniden okur, yani anahtar değişince en geç bir gün içinde kendiliğinden düzelir. Dosya okunamazsa `lib.js` içindeki son bilinen anahtar kullanılır.

Kick bu bağlantıyı tamamen bırakırsa Kick tarafı çalışmaz ve kodun güncellenmesi gerekir.

## Geliştirme

Derleme adımı ve bağımlılık yok.

```sh
python3 -m http.server 8000   # http://localhost:8000
node test.mjs                 # parser ve ayar testleri
```

| Dosya | İçerik |
| --- | --- |
| `index.html` | Ayar sayfası |
| `overlay.html` | OBS'e eklenen katman |
| `lib.js` | Ortak mantık: ayarlar, Twitch ve Kick mesaj çözümleme, rozet ve emote eşleme |
| `kick.json` | Güncel Kick anahtarı |
| `scripts/kick-key.mjs` | Anahtarı güncelleyen script |
| `test.mjs` | Testler |

Önizlemenin sol üstündeki durum yazısı ("twitch: bağlı · kick: bağlı") yalnızca ayar sayfasında görünür, OBS linkinde görünmez.
