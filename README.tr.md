# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · **Türkçe** · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

YouTube’a düzenli bir indirme düğmesi ekleyen bir userscript. Tek bir menü
geçerli video karesini, küçük resmi, videoyu (720p’ye kadar) veya ses parçasını
kaydeder — normal videolarda, canlı yayınlarda ve Shorts’ta.

- **Geçerli kare** — tam olarak duraklatılmış kare, PNG veya JPEG olarak
  kaydedilir; yanında tek tıkla **Panoya kopyala** düğmesi bulunur.
- **Küçük resim** — oynatıcı yanıtının bildiği en büyük varyant; yedek olarak
  bilinen `i.ytimg.com` boyutları ve karedeki gibi tek tıkla **Panoya kopyala**
  düğmesi kullanılır.
- **Video** — ilerlemeli akışlar (genellikle 360p) doğrudan kaydedilir; istenen
  kalite yalnızca ayrı DASH parçaları olarak varsa betik videoyu ve sesi indirir
  ve tarayıcıda tek bir MP4 olarak birleştirir. Video birden çok ses dili
  sunuyorsa iki yol da önce hangi parçanın kaydedileceğini sorar.
- **Yalnızca ses** — ses parçası M4A olarak; YouTube sesi yalnızca WebM olarak
  sunuyorsa WebM olarak; birden çok dil varsa hangisinin kullanılacağı sorulur.
- **Ayarlar** — arayüz dili (otomatik ve 10 dil), kare biçimi, sıfırlama ve tanı
  için **Günlükleri kopyala**.
- YouTube’a uygun açık ve koyu temalar, açılış ve kapanış animasyonları, klavye
  gezinmesi, iptal edilebilir indirmeler ve okunabilir hata kodları.

Her şey tarayıcıda yerel olarak çalışır: sunucu yok, analiz yok ve indirmenin
kendisi için gereken YouTube ile `googlevideo.com` istekleri dışında hiçbir yere
veri gönderilmez.

> **Durum:** `1.8.1`, ilk genel sürüm çizgisi. Masaüstü oynatıcı destekleniyor;
> daha fazla iyileştirme planlanıyor. Betiğin `@updateURL` / `@downloadURL`
> değerleri `main` dalına işaret eder, bu yüzden aşağıdaki doğrudan kurulum
> bağlantısı her zaman en yeni derlemeye gider.

## Ekran görüntüleri

Gerçek userscript canlı bir YouTube sayfasında.

![Bir videoda açık indirme menüsü](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**İndirme menüsü** — tek bir menü duraklatılmış kareyi, küçük resmi, videoyu YouTube'un sunduğu her kalitede veya ses parçasını kaydeder.

| | |
|---|---|
| ![Kaliteler ve yalnızca ses satırıyla biçim listesi](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formatlar ve ses** — liste YouTube'un gerçekten sunduğu kaliteleri kapsayıcı ve boyutla birlikte gösterir; ayrıca yalnızca ses satırı bulunur | ![Dil ve kare biçimiyle ayarlar](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Ayarlar** — arayüz dili, kare biçimi, sıfırlama ve günlükleri kopyalama |

![Shorts eylem çubuğunda indirme menüsü](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — aynı menü eylem çubuğundan sola açılır ve dublajlı ses parçaları adlandırılır.

## Hızlı kurulum

1. Bir userscript yöneticisi kurun — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) veya
   [ScriptCat](https://scriptcat.org/).
2. Aşağıdaki kurulum bağlantısını açın; yönetici kurulumu önerir.

**Kurulum bağlantısı (GitHub — en yeni):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Bağlantıdan kurulum (panel)

| Yönetici | Yol |
|---------|------|
| Tampermonkey | Panel → **Araçlar** → **Bağlantıdan yükle** |
| Violentmonkey | Panel → **+** → **Bağlantıdan yükle** |
| ScriptCat | [Eklentiyi](https://scriptcat.org/) kurun, ardından doğrudan bağlantıyla **Bağlantıdan yükle** |

### Elle kurulum

1. Derlenmiş [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) dosyasını açın (veya klonladıktan sonra `npm run build` çalıştırın).
2. Dosyanın tamamını kopyalayın.
3. Yöneticinizde yeni bir betik oluşturun, kodu yapıştırın ve kaydedin.

## Güncellemeler

Başlıkta `main` dalındaki doğrudan dosyalara işaret eden `@updateURL` ve
`@downloadURL` bulunur, bu yüzden desteklenen yöneticiler betiği otomatik
günceller. Bakımcılar için sürüm adımları:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Nasıl kullanılır

- **Normal video ve canlı yayın.** Yuvarlak indirme düğmesi iki yerde görünür:
  videonun altındaki işlem çubuğunda — **Paylaş**, **Kaydet** ve YouTube’un kendi
  indirme düğmesinin yanında, aynı tonlu stilde — ve oynatıcının sağ denetim
  çubuğunda, dişlinin solunda. İkisi de aynı menüyü açar (sırasıyla düğmenin
  altında ve üstünde). İşlem çubuğu yoksa oynatıcıdaki düğme kalır; iki çubuk da
  yoksa düğme oynatıcının sağ üst köşesinde yüzer.
- **Shorts.** Düğme sağdaki işlem çubuğunda görünür; işaretleme değişirse
  oynatıcının yanında yüzen bir düğmeye döner. Menü solda açılır.
- **Kare.** Videoyu duraklatın, menüyü açın ve **Kareyi kaydet** seçin. Yanındaki
  kopyalama düğmesi panoya bir PNG koyar.
- **Kalite.** Liste gerçekten kullanılabilir biçimleri gösterir: çözünürlük,
  kapsayıcı ve boyut. Tek dosyalı satır doğrudan indirir; bir yükseklik yalnızca
  ayrı DASH parçaları olarak varsa birleştirme satırı bunları tarayıcıda tek bir
  MP4'te birleştirir ve yalnızca o yükseklikte oynatılabilir tek dosyalı sürüm
  yoksa sunulur. Video birden çok ses dili taşıyorsa ilerlemeli satırın ipucu
  bunları listeler ve tıklama hangisinin kaydedileceğini sorar; ilerlemeli dosya
  seçilen parçayla yeniden birleştirilir.
- **İptal.** İndirme sürerken satır ilerlemeyi ve bir iptal düğmesini gösterir.
  Menüyü kapatmak indirmeyi kesmez.

- Tüm arayüz metinleri ve düğme etiketleri, ayar değiştikten sonra da yeniden
  yükleme olmadan seçilen dili izler. Menü normal bir iletişim kutusudur: `Tab`
  ve ok tuşları gezinir, `Enter` bir öğeyi çalıştırır, `Esc` menüyü kapatır ve
  odağı açan düğmeye geri verir.

## Özellikler

### Tek menü, kaydedilecek dört şey

Menü kaydedilebileceklere göre gruplanır ve bir grup yalnızca sunacak bir şeyi
varsa görünür:

- **Geçerli kare** — `<video>` öğesinden oynatma çözünürlüğünde bir canvas’a
  çizilir ve dosya adında karenin zamanıyla kaydedilir (örneğin
  `Başlık [kare 01-02-03].png`), böylece aynı videodan birkaç kare birbirinin
  üzerine yazmaz. PNG kayıpsızdır; JPEG daha küçüktür ve ayarlardaki kaliteyi
  kullanır. Yanındaki **Kopyala** düğmesi panoya bir PNG koyar (asenkron pano
  PNG’yi güvenilir biçimde kabul eder); eski yöneticiler için HTML yedeği vardır.
- **Küçük resim** — oynatıcı yanıtında listelenen en büyük küçük resim; yanıt
  yoksa betik olağan `maxresdefault`, `sddefault`, `hqdefault`, `mqdefault` ve
  `default` adlarını bu sırayla dener ve yüklenen ilkini tutar. Yanındaki
  **Kopyala** düğmesi, YouTube’un sunduğu JPEG’i dönüştürerek görseli PNG olarak
  panoya koyar.
- **Video** — 720p’ye kadar her ilerlemeli biçim, kalite ve kapsayıcı başına bir
  satır, ayrıca yalnızca DASH parçaları olarak var olan yükseklikler için
  birleştirme seçenekleri. Her satır kendi çözünürlüğünü, kapsayıcısını ve
  boyutunu belirtir. Video birden çok ses dili taşıyorsa satırın ipucu bunları
  listeler ve tıklama, indirmeden önce parçaları gösterir: önce arayüz dili,
  sonra varsayılan parça — birleştirmede de ilerlemeli dosyada da.
- **Ses** — en iyi `audio/mp4` (AAC) parçası M4A olarak; video birden çok dil
  sunuyorsa aynı seçim sunulur.

Çalışamayacak seçenekler yine de görünür, devre dışı ve tek satırlık bir
gerekçeyle — asla sessizce gizlenmez.

### Tarayıcıda birleştirme

YouTube 720p’yi yalnızca ayrı H.264 video ve AAC ses parçaları olarak sunar.
Birleştirme satırı seçildiğinde betik:

1. iki parçayı aralık istekleriyle, dört bağlantı üzerinden 2 MB’lık bloklar
   hâlinde indirir ve birleşik ilerlemeyi bildirir;
2. bunları [`mp4box.js`](https://github.com/gpac/mp4box.js) ile tek bir MP4’te
   yeniden çoğullar — `ffmpeg.wasm` yok, sunucu yok; `avcC` ve `esds` girdileri
   kaynak parçalardan kopyalanır, böylece çıktı tarayıcılarda ve oynatıcılarda
   yerel olarak oynar;
3. sonucu tarayıcıya vermeden önce içinde bir `moov` ve bir `mdat` kutusu olduğunu
   ve en az 1 KB olduğunu doğrular; böylece kesik bir dosya indirme değil, hata
   olur.

### YouTube’un bağlantı politikasını aşan indirmeler

`googlevideo.com` düz bir GET isteğine `403` yanıtı verir, imzalı bağlantı başına
yalnızca birkaç megabayt sunar ve giderek daha çok PO belirteci ister ya da
yalnızca SABR taslakları verir. Betik bunu oynatıcı gibi ele alır:

- her medya isteği açık bir `Range` isteğidir; `bytes=0-1` yoklaması tam uzunluğu
  ve aralıkların dikkate alınıp alınmadığını öğrenir;
- oynatıcının kullandığı tam imzalı bağlantı yeniden kullanılır — `n` parametresi
  zaten çözülmüştür ve PO belirteci zaten eklenmiştir;
- imzalı bir bağlantı indirmenin ortasında çalışmayı bırakırsa aynı blok, aynı
  konumdan oynatıcıdan alınan yeni bir bağlantıyla devam eder; hiçbir şey
  atılmaz ve ilerleme asla geri gitmez;
- sayfa yalnızca SABR taslakları sunuyorsa oynatıcıya doğrulanmış yedek
  istemciler (TVHTML5, Android VR, visionOS, iOS Producer, Android) üzerinden
  sorulur ve doğrudan bağlantı içeren ilk yanıt kullanılır;
- reddedilen ilerlemeli akış, aynı yükseklikteki uyarlanabilir çifte geçer ve
  kalite ile ses korunarak birleştirilir.

### Yerel görünen bir arayüz

- Menü bir shadow root içinde oluşturulur, böylece YouTube stilleri içeri, bizim
  stillerimiz dışarı sızamaz.
- Renkler YouTube’un açık ve koyu temalarını izler; 12 px yüzeyler, 8 px satır
  vurguları, 24 px simgeler ve `#065fd4` / `#3ea6ff` vurguları kullanılır.
- Açılış ve kapanış düğmeden animasyonla gelir (yukarı, aşağı veya sola);
  bölümler sırayla yükselir; `prefers-reduced-motion` hepsini kapatır.
- Bildirimler, hata kodunu kendi etiketinde taşıyan YouTube tarzı snackbar’lardır.
- Odak halkaları, düğmedeki `aria-*` durumu ve bir odak tuzağı menüyü klavyeyle
  kullanılabilir kılar.

## Sınırlamalar

- **720p tavan.** İlk sürüm çizgisinin bilinçli bir sınırı; daha yüksek
  çözünürlükler başka bir işlem hattı gerektiren VP9/AV1 ve `n` kısıtlamasına
  dayanır.
- Yalnızca `www.youtube.com` masaüstü oynatıcısı desteklenir. Mobil web
  (`m.youtube.com`) farklı bir denetim çubuğu kullanır ve desteklenmez.
- `signatureCipher` ile korunan akışlar desteklenmez: bu satırlar görünür ama bir
  açıklamayla devre dışıdır. İmza atlatma uygulanmamıştır.
- Birleştirme yalnızca MP4 içinde H.264 (AVC) + AAC destekler. YouTube bu çifti
  sunmuyorsa ilerlemeli bir akış ya da yalnızca ses indirmesi kalır.
- Oynatıcı ne yeni bağlantılar ne de doğrudan bağlantılı bir yedek istemci
  sunuyorsa indirme bozuk bir dosya yerine `YD-3004` ile biter.
- DRM’li, ücretli ve özel videolar ile yaş kısıtlı videolar kullanılamaz.
- Sürmekte olan bir canlı yayında kare ve küçük resim kaydedilebilir; tam video
  dosyası ancak yayın bittikten sonra oluşur.
- Birleştirilmiş dosya, doğru parçalara sahip normal bir MP4’tür ama YouTube’un
  kendi üst verilerini (bölümler, altyazılar vb.) içermez.
- Birleştirme ana iş parçacığında yapılır, bu yüzden birkaç yüz megabaytlık bir
  dosyayı oluşturmak sekmeyi kısa süre dondurabilir.

## Ayarlar

Menüyü açın ve altbilgisindeki **Ayarlar**’ı seçin.

| Ayar | Değerler | Varsayılan |
| --- | --- | --- |
| Dil | Otomatik / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Otomatik (tarayıcı dili) |
| Kare formatı | PNG / JPEG | PNG |

- **Otomatik**, tarayıcının tercih ettiği dilleri izler ve sözlüğü olan ilkini
  kullanır (`de-AT` → Almanca, `pt-BR` → Portekizce, `es-419` → İspanyolca);
  desteklenmeyen bir dil İngilizceye döner. Dil seçici, her dili kendi adıyla
  gösteren bir açılır listedir.
- Bir ayarı değiştirmek hemen uygulanır ve `yd_settings_v1` anahtarıyla
  `localStorage`’a kaydedilir; onaylanacak bir şey yoktur.
- **Varsayılanlara sıfırla** hiçbir şey sormaz ve iki ayarı da geri yükler.
- **Günlükleri kopyala** temizlenmiş bir tanı raporunu kopyalar (aşağıya bakın).
  İmzalı bağlantı parametreleri raporda asla görünmez.

Gelecekteki ayarlar aynı kurala uyar: bilinmeyen anahtarlar yükleme, kaydetme ve
sıfırlamada atılır, geçersiz değerler varsayılanlarla değiştirilir; böylece eski
veya elle düzenlenmiş bir depo kaydı menüyü asla bozamaz.

## Hata kodları

Her mesaj, koduyla birlikte bir bildirim olarak gösterilir; böylece bir rapor tam
arıza adını verebilir.

| Kod | Anlamı |
| --- | --- |
| `YD-1001` | Dahili olay veriyolu başarısız oldu |
| `YD-1002` / `YD-1003` | Depolama veya ayarlar kullanılamıyor |
| `YD-1101` | Gezinme izleme başarısız oldu |
| `YD-2001` / `YD-2002` | Oynatıcı verileri okunamadı |
| `YD-2101` / `YD-2102` | Biçim yok / akış imzayla korunuyor |
| `YD-3001` / `YD-3002` | HTTP veya ağ hatası |
| `YD-3003` | Tarayıcı dosyayı kaydedemedi |
| `YD-3004` | YouTube medya isteğini reddetti (403) |
| `YD-4101` | Tarayıcı video karesine erişimi engelledi |
| `YD-4102` | Görüntü panoya kopyalanamadı |
| `YD-5101` / `YD-5102` | Birleştirme hatası / desteklenmeyen kodekler |

## Tanı

**Ayarlar → Günlükleri kopyala** panoya sürüm, saat, sayfa (yalnızca `v=<id>`),
user agent, userscript yöneticisi, ayarlar ve son 400 günlük kaydını içeren bir
rapor koyar: oynatıcı yanıtının kaynağı, her yedek istemci isteği, aralık
yoklaması, her blok, bağlantı yenilemeleri, birleştirmeler, kaydetmeler ve
kodlarıyla hatalar.

Rapor güvenle iletilebilir: bir medya bağlantısından yalnızca ana makine, `itag`
ve `mime` tutulur, böylece `pot`, `expire` ve `n` tarayıcıdan asla çıkmaz.

Konsolda daha fazla ayrıntı için `localStorage.setItem('yd_debug', '1')`
çalıştırıp sayfayı yenileyin; `debug`/`info` satırları da konsola yazılır.
`warn`/`error` her zaman yazılır. Anahtarı
`localStorage.removeItem('yd_debug')` ile kaldırın.

## Geliştirme

```bash
npm install
npm run dev            # Userscript için Vite + sıcak yeniden yükleme
npm run lint           # statik kontroller (ESLint)
npm test               # birim ve entegrasyon testleri (node:test)
npm run check:i18n     # tüm sözlükler İngilizce anahtarlarla eşleşir
npm run check:version  # constants/package.json/package-lock içindeki sürüm
npm run check:licenses # THIRD_PARTY_LICENSES kurulu paketlerle eşleşir
npm run build          # lint + dist/ + depo kökünde bir kopya
npm run verify:artifacts
npm run ci             # yukarıdakilerin tümü sırayla
```

Sürüm, görünür her değişiklikte dört yerde birden yükseltilmelidir —
`src/core/constants.js`, `package.json`, `package-lock.json` ve `CHANGELOG.md` —
yoksa `npm run ci` `check:version` adımında başarısız olur.

Yığın: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
ES modülleri ve [`mp4box.js`](https://github.com/gpac/mp4box.js). Testler yerleşik
`node:test` kullanır; birleştirme entegrasyon testi `PATH` içinde
`ffmpeg`/`ffprobe` gerektirir ve bunlar yoksa atlanır.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — modül haritası ve veri akışı.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — derleme, yerel test, hata ayıklama,
  elle kontrol listesi ve sürüm yayınlama.
- [CONTRIBUTING.md](CONTRIBUTING.md) — kurallar ve pull request süreci.
- [AGENTS.md](AGENTS.md) — depoda çalışan yapay zekâ ajanları için talimatlar.

## Lisans

[MIT](LICENSE) © 2026 NemoKing1210. Paketlenmiş bağımlılıklar, bildirimleriyle
birlikte [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES) içinde listelenmiştir.

Bu proje YouTube veya Google ile ilişkili değildir. Yalnızca haklarına sahip
olduğunuz içerikleri indirin.
