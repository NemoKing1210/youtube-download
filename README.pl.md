# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Italiano](README.it.md) · **Polski** · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Userscript, który dodaje do YouTube schludny przycisk pobierania. Jedno
menu zapisuje bieżącą klatkę wideo, miniaturę, wideo (do 720p) lub jego ścieżkę
dźwiękową — zarówno w zwykłych filmach, jak i transmisjach na żywo oraz Shorts.

- **Bieżąca klatka** — dokładnie zatrzymana klatka, zapisana jako PNG lub JPEG, z
  przyciskiem **Kopiuj do schowka** obok.
- **Miniatura** — największy wariant znany z odpowiedzi odtwarzacza, z typowymi
  rozmiarami `i.ytimg.com` jako rezerwą i tym samym przyciskiem **Kopiuj do
  schowka** co klatka.
- **Wideo** — strumienie progresywne (zwykle 360p) są zapisywane bezpośrednio;
  gdy wybrana jakość istnieje tylko jako osobne ścieżki DASH, skrypt pobiera
  wideo i dźwięk i łączy je w MP4 w przeglądarce. Jeśli wideo ma kilka języków
  dźwięku, każda z tych dróg najpierw pyta, którą ścieżkę zapisać.
- **Tylko dźwięk** — ścieżka dźwiękowa jako M4A albo WebM, gdy YouTube podaje
  dźwięk tylko w WebM; przy kilku językach również pyta o wybór.
- **Ustawienia** — język interfejsu (automatycznie i 10 języków), format klatki,
  reset i **Kopiuj dziennik** do diagnostyki.
- Jasny i ciemny motyw dopasowany do YouTube, animacje otwierania i zamykania,
  nawigacja klawiaturą, anulowane pobierania i czytelne kody błędów.

Wszystko działa lokalnie w przeglądarce: bez serwerów, analityki i wysyłania
danych gdziekolwiek poza zapytania do YouTube i `googlevideo.com`, których
potrzebuje samo pobieranie.

> **Stan:** `1.8.1`, pierwsza publiczna linia wersji. Obsługiwany jest odtwarzacz
> desktopowy; planowane są dalsze ulepszenia. `@updateURL` / `@downloadURL`
> skryptu wskazują na `main`, więc surowy adres instalacji poniżej zawsze
> prowadzi do najnowszej kompilacji.

## Zrzuty ekranu

Prawdziwy userscript na działającej stronie YouTube.

![Menu pobierania otwarte na filmie](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Menu pobierania** — jedno menu zapisuje zatrzymaną klatkę, miniaturę, wideo w każdej jakości oferowanej przez YouTube albo ścieżkę audio.

| | |
|---|---|
| ![Lista formatów z jakościami i wierszem tylko dźwięku](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formaty i dźwięk** — lista pokazuje jakości, które YouTube rzeczywiście udostępnia, z kontenerem i rozmiarem, oraz osobny wiersz tylko z dźwiękiem | ![Ustawienia z językiem i formatem klatki](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Ustawienia** — język interfejsu, format klatki, resetowanie i kopiowanie logów |

![Menu pobierania na pasku akcji Shorts](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — to samo menu otwiera się w lewo z paska akcji, a ścieżki dźwiękowe z dubbingiem są nazwane.

## Szybka instalacja

1. Zainstaluj menedżera userscriptów — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) lub
   [ScriptCat](https://scriptcat.org/).
2. Otwórz adres instalacji poniżej; menedżer zaproponuje instalację.

**Adres instalacji (GitHub — najnowszy):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Instalacja z adresu URL (panel)

| Menedżer | Ścieżka |
|---------|------|
| Tampermonkey | Panel → **Narzędzia** → **Zainstaluj z adresu URL** |
| Violentmonkey | Panel → **+** → **Zainstaluj z adresu URL** |
| ScriptCat | Zainstaluj [rozszerzenie](https://scriptcat.org/), a następnie **Zainstaluj z adresu URL** z surowym adresem |

### Instalacja ręczna

1. Otwórz zbudowany [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) (albo uruchom `npm run build` po sklonowaniu).
2. Skopiuj cały plik.
3. W menedżerze utwórz nowy skrypt, wklej kod i zapisz.

## Aktualizacje

Nagłówek zawiera `@updateURL` i `@downloadURL` wskazujące na surowe pliki na
`main`, więc obsługiwane menedżery aktualizują skrypt automatycznie. Kroki
wydania dla opiekunów:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Jak używać

- **Zwykłe wideo i transmisja na żywo.** Okrągły przycisk pobierania pojawia się
  dwa razy: na pasku działań pod filmem — obok **Udostępnij**, **Zapisz** i
  własnego przycisku pobierania YouTube, w tym samym tonowym stylu — oraz w
  prawym pasku sterowania odtwarzacza, na lewo od zębatki. Oba otwierają to samo
  menu (odpowiednio pod i nad przyciskiem). Jeśli brakuje paska działań, przycisk
  w odtwarzaczu zostaje; jeśli brakuje obu pasków, przycisk unosi się w prawym
  górnym rogu odtwarzacza.
- **Shorts.** Przycisk pojawia się na pasku działań po prawej; jeśli znaczniki
  się zmienią, przechodzi w pływający przycisk obok odtwarzacza. Menu otwiera się
  po lewej.
- **Klatka.** Zatrzymaj wideo, otwórz menu i wybierz **Zapisz klatkę**. Przycisk
  kopiowania obok umieszcza PNG w schowku.
- **Jakość.** Lista pokazuje formaty faktycznie dostępne: rozdzielczość, kontener
  i rozmiar. Wiersz pojedynczego pliku pobiera bezpośrednio; gdy wysokość istnieje
  tylko jako osobne ścieżki DASH, wiersz łączenia scala je w jeden MP4 w
  przeglądarce i jest oferowany tylko wtedy, gdy ta wysokość nie ma odtwarzalnej
  wersji w jednym pliku. Jeśli wideo ma kilka języków dźwięku, podpowiedź wiersza
  progresywnego je wymienia, a kliknięcie pyta, który zapisać; plik progresywny
  jest wtedy ponownie łączony z wybraną ścieżką.
- **Anulowanie.** Podczas pobierania wiersz pokazuje postęp i przycisk
  anulowania. Zamknięcie menu nie przerywa pobierania.

- Wszystkie teksty interfejsu i etykiety przycisku podążają za wybranym językiem,
  także po zmianie ustawienia — bez przeładowania. Menu jest zwykłym oknem
  dialogowym: `Tab` i strzałki poruszają, `Enter` uruchamia element, `Esc`
  zamyka je i zwraca fokus do przycisku, który je otworzył.

## Funkcje

### Jedno menu, cztery rzeczy do zapisania

Menu jest pogrupowane według tego, co można zapisać, a grupa pojawia się tylko
wtedy, gdy ma coś do zaoferowania:

- **Bieżąca klatka** — rysowana z elementu `<video>` na canvas w rozdzielczości
  odtwarzania i zapisywana z czasem klatki w nazwie pliku (na przykład
  `Tytuł [klatka 01-02-03].png`), aby kilka klatek z jednego filmu nigdy się nie
  nadpisało. PNG jest bezstratny; JPEG jest mniejszy i używa jakości z ustawień.
  Przycisk **Kopiuj** obok umieszcza PNG w schowku (asynchroniczny schowek
  niezawodnie przyjmuje PNG), z zapasem HTML dla starszych menedżerów.
- **Miniatura** — największa miniatura wymieniona w odpowiedzi odtwarzacza; gdy
  odpowiedź jest niedostępna, skrypt próbuje zwykłych nazw `maxresdefault`,
  `sddefault`, `hqdefault`, `mqdefault` i `default` w tej kolejności i zachowuje
  pierwszą, która się wczyta. Przycisk **Kopiuj** obok umieszcza obraz w schowku
  jako PNG, konwertując JPEG przesyłany przez YouTube.
- **Wideo** — każdy format progresywny do 720p, jeden wiersz na jakość i
  kontener, oraz opcje łączenia dla wysokości istniejących tylko jako ścieżki
  DASH. Każdy wiersz podaje własną rozdzielczość, kontener i rozmiar. Jeśli
  wideo ma kilka języków dźwięku, podpowiedź wiersza je wymienia, a kliknięcie
  wyświetla je przed pobraniem: najpierw język interfejsu, potem ścieżka
  domyślna — zarówno przy łączeniu, jak i przy pliku progresywnym.
- **Dźwięk** — najlepsza ścieżka `audio/mp4` (AAC) jako M4A, z tym samym
  wyborem języka, gdy wideo ma ich kilka.

Opcje, które nie mogą zadziałać, nadal są widoczne — wyłączone, z jednolinijkowym
powodem — nigdy po cichu ukryte.

### Łączenie w przeglądarce

YouTube podaje 720p tylko jako osobne ścieżki wideo H.264 i dźwięku AAC. Po
wybraniu wiersza łączenia skrypt:

1. pobiera obie ścieżki zapytaniami zakresowymi, w blokach po 2 MB przez cztery
   połączenia, raportując łączny postęp;
2. remuksuje je do jednego MP4 za pomocą
   [`mp4box.js`](https://github.com/gpac/mp4box.js) — bez `ffmpeg.wasm` i bez
   serwera; wpisy `avcC` i `esds` są kopiowane ze ścieżek źródłowych, więc wynik
   odtwarza się natywnie w przeglądarkach i odtwarzaczach;
3. sprawdza, czy wynik ma boks `moov` i `mdat` oraz co najmniej 1 KB, zanim
   przekaże go przeglądarce, aby obcięty plik był błędem, a nie pobieraniem.

### Pobierania odporne na politykę linków YouTube

`googlevideo.com` odpowiada na zwykły GET kodem `403`, wydaje tylko kilka
megabajtów na podpisany adres URL i coraz częściej wymaga tokena PO albo podaje
tylko atrapy SABR. Skrypt radzi sobie z tym tak jak odtwarzacz:

- każde zapytanie o media jest jawnym zapytaniem `Range`; sonda `bytes=0-1`
  ustala dokładną długość i czy zakresy są respektowane;
- ponownie używany jest dokładny podpisany adres URL, którego użył odtwarzacz —
  jego parametr `n` jest już rozwiązany, a token PO już dołączony;
- gdy podpisany adres przestaje działać w trakcie pobierania, ten sam blok
  kontynuuje od tego samego przesunięcia na świeżym adresie od odtwarzacza, więc
  nic nie jest odrzucane, a postęp nigdy się nie cofa;
- gdy strona oferuje tylko atrapy SABR, odtwarzacz jest pytany przez sprawdzone
  klienty zapasowe (TVHTML5, Android VR, visionOS, iOS Producer, Android) i
  używana jest pierwsza odpowiedź z bezpośrednimi adresami;
- odrzucony strumień progresywny przechodzi na adaptacyjną parę tej samej
  wysokości i jest łączony, zachowując jakość i dźwięk.

### Interfejs wyglądający natywnie

- Menu renderuje się w shadow root, więc style YouTube nie mogą wejść, a nasze
  nie mogą wyjść.
- Kolory podążają za jasnym i ciemnym motywem YouTube, z powierzchniami 12 px,
  podświetleniem wiersza 8 px, ikonami 24 px i akcentami `#065fd4` / `#3ea6ff`.
- Otwieranie i zamykanie animuje się od przycisku (w górę, w dół lub w lewo);
  sekcje wznoszą się kolejno; `prefers-reduced-motion` wyłącza to wszystko.
- Toasty to snackbary w stylu YouTube z kodem błędu na własnej etykiecie.
- Pierścienie fokusu, stan `aria-*` przycisku i pułapka fokusu pozwalają używać
  menu z klawiatury.

## Ograniczenia

- **720p to sufit.** Świadomy limit pierwszej linii wersji; wyższe rozdzielczości
  opierają się na VP9/AV1 i dławieniu `n`, które wymagają innego potoku.
- Obsługiwany jest tylko odtwarzacz desktopowy `www.youtube.com`. Wersja mobilna
  (`m.youtube.com`) używa innego paska sterowania i nie jest obsługiwana.
- Strumienie chronione przez `signatureCipher` nie są obsługiwane: te wiersze są
  widoczne, ale wyłączone z wyjaśnieniem. Obejście podpisu nie jest
  zaimplementowane.
- Łączenie obsługuje tylko H.264 (AVC) + AAC w MP4. Jeśli YouTube nie oferuje tej
  pary, zostaje strumień progresywny albo pobieranie samego dźwięku.
- Jeśli odtwarzacz nie oferuje ani świeżych adresów, ani klienta zapasowego z
  bezpośrednimi linkami, pobieranie kończy się kodem `YD-3004`, a nie uszkodzonym
  plikiem.
- Filmy z DRM, płatne i prywatne oraz filmy z ograniczeniem wieku są niedostępne.
- W trwającej transmisji można zapisać klatkę i miniaturę; pełny plik wideo
  istnieje dopiero po zakończeniu transmisji.
- Połączony plik to zwykłe MP4 z poprawnymi ścieżkami, ale bez własnych metadanych
  YouTube (rozdziałów, napisów itd.).
- Łączenie odbywa się w wątku głównym, więc składanie pliku o rozmiarze kilkuset
  megabajtów może na chwilę zamrozić kartę.

## Ustawienia

Otwórz menu i wybierz **Ustawienia** w jego stopce.

| Ustawienie | Wartości | Domyślnie |
| --- | --- | --- |
| Język | Automatycznie / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automatycznie (język przeglądarki) |
| Format klatki | PNG / JPEG | PNG |

- **Automatycznie** podąża za preferowanymi językami przeglądarki i używa
  pierwszego z słownikiem (`de-AT` → niemiecki, `pt-BR` → portugalski, `es-419`
  → hiszpański); nieobsługiwany język przechodzi na angielski. Wybór języka to
  lista rozwijana pokazująca każdy język pod jego własną nazwą.
- Zmiana ustawienia działa natychmiast i jest zapisywana w `localStorage` pod
  `yd_settings_v1`; nie ma nic do potwierdzenia.
- **Przywróć domyślne** nic nie pyta i przywraca oba ustawienia.
- **Kopiuj dziennik** kopiuje oczyszczony raport diagnostyczny (patrz niżej).
  Podpisane parametry adresów URL nigdy w nim nie występują.

Przyszłe ustawienia podlegają tej samej regule: nieznane klucze są odrzucane przy
wczytywaniu, zapisie i resecie, a nieprawidłowe wartości zastępowane domyślnymi,
więc stary lub ręcznie edytowany wpis w magazynie nigdy nie zepsuje menu.

## Kody błędów

Każdy komunikat jest pokazywany jako toast razem z kodem, więc raport może
wskazać dokładną awarię.

| Kod | Znaczenie |
| --- | --- |
| `YD-1001` | Awaria wewnętrznej szyny zdarzeń |
| `YD-1002` / `YD-1003` | Magazyn lub ustawienia niedostępne |
| `YD-1101` | Śledzenie nawigacji nie powiodło się |
| `YD-2001` / `YD-2002` | Nie udało się odczytać danych odtwarzacza |
| `YD-2101` / `YD-2102` | Brak formatów / strumień chroniony podpisem |
| `YD-3001` / `YD-3002` | Błąd HTTP lub sieci |
| `YD-3003` | Przeglądarka nie mogła zapisać pliku |
| `YD-3004` | YouTube odrzucił zapytanie o media (403) |
| `YD-4101` | Przeglądarka zablokowała dostęp do klatki wideo |
| `YD-4102` | Nie udało się skopiować obrazu do schowka |
| `YD-5101` / `YD-5102` | Błąd łączenia / nieobsługiwane kodeki |

## Diagnostyka

**Ustawienia → Kopiuj dziennik** umieszcza w schowku raport z wersją, czasem,
stroną (tylko `v=<id>`), user agentem, menedżerem userscriptów, ustawieniami i
ostatnimi 400 wpisami dziennika: źródło odpowiedzi odtwarzacza, każde zapytanie do
klienta zapasowego, sondę zakresów, każdy blok, odświeżenia adresów URL, łączenia,
zapisy i błędy z ich kodami.

Raport można bezpiecznie przekazywać dalej: z adresu mediów pozostają tylko host,
`itag` i `mime`, więc `pot`, `expire` i `n` nigdy nie opuszczają przeglądarki.

Aby uzyskać więcej szczegółów w konsoli, uruchom
`localStorage.setItem('yd_debug', '1')` i przeładuj; linie `debug`/`info` będą
wtedy też drukowane w konsoli. `warn`/`error` drukują się zawsze. Usuń klucz przez
`localStorage.removeItem('yd_debug')`.

## Rozwój

```bash
npm install
npm run dev            # Vite + hot reload userscriptu
npm run lint           # statyczne kontrole (ESLint)
npm test               # testy jednostkowe i integracyjne (node:test)
npm run check:i18n     # wszystkie słowniki zgodne z kluczami angielskimi
npm run check:version  # wersja w constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES zgodne z zainstalowanymi pakietami
npm run build          # lint + dist/ + kopia w katalogu głównym repozytorium
npm run verify:artifacts
npm run ci             # wszystko powyżej po kolei
```

Wersję trzeba podnosić w czterech miejscach naraz przy każdej widocznej zmianie —
`src/core/constants.js`, `package.json`, `package-lock.json` i `CHANGELOG.md` —
inaczej `npm run ci` nie przejdzie `check:version`.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
moduły ES i [`mp4box.js`](https://github.com/gpac/mp4box.js). Testy używają
wbudowanego `node:test`; test integracyjny łączenia wymaga `ffmpeg`/`ffprobe` w
`PATH` i jest bez nich pomijany.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — mapa modułów i przepływ danych.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — kompilacja, testy lokalne,
  debugowanie, ręczna lista kontrolna i wydawanie.
- [CONTRIBUTING.md](CONTRIBUTING.md) — zasady i proces pull requestów.
- [AGENTS.md](AGENTS.md) — instrukcje dla agentów AI pracujących w repozytorium.

## Licencja

[MIT](LICENSE) © 2026 NemoKing1210. Dołączone zależności są wymienione wraz z
ich notami w [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Projekt nie jest powiązany z YouTube ani Google. Pobieraj tylko treści, do
których masz prawa.
