# YouTube Download

[English](README.md) · [Русский](README.ru.md) · **Deutsch** · [Español](README.es.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Ein Userscript, das YouTube eine aufgeräumte Download-Schaltfläche
hinzufügt. Ein Menü speichert das aktuelle Videobild, das Vorschaubild, das Video
(bis 720p) oder die Tonspur — bei normalen Videos, Livestreams und Shorts
gleichermaßen.

- **Aktuelles Bild** — genau das pausierte Bild, gespeichert als PNG oder JPEG,
  mit einer Ein-Klick-Schaltfläche **In die Zwischenablage kopieren** daneben.
- **Vorschaubild** — die größte Variante aus der Player-Antwort, mit den
  bekannten `i.ytimg.com`-Größen als Ausweichlösung und derselben
  Ein-Klick-Schaltfläche **In die Zwischenablage kopieren** wie beim Bild.
- **Video** — progressive Streams (meist 360p) werden direkt gespeichert; gibt es
  die gewünschte Qualität nur als getrennte DASH-Spuren, lädt das Skript Video
  und Audio herunter und führt sie im Browser zu einer MP4 zusammen. Bietet das
  Video mehrere Audiosprachen, fragt jeder dieser Wege zuerst, welche Spur
  gespeichert werden soll.
- **Nur Audio** — die Tonspur als M4A oder WebM, wenn YouTube das Audio nur als
  WebM liefert; bei mehreren Sprachen wird auch hier gefragt.
- **Einstellungen** — Oberflächensprache (automatisch plus 10 Sprachen),
  Bildformat, Zurücksetzen und **Protokolle kopieren** für die Diagnose.
- Helle und dunkle Themes passend zu YouTube, Öffnungs- und Schließanimationen,
  Tastaturnavigation, abbrechbare Downloads und lesbare Fehlercodes.

Alles läuft lokal im Browser: keine Server, keine Analyse, keine Datenübertragung
außer den Anfragen an YouTube und `googlevideo.com`, die der Download selbst
braucht.

> **Status:** `1.8.1`, die erste öffentliche Versionslinie. Der Desktop-Player
> wird unterstützt; weitere Verbesserungen sind geplant. `@updateURL` /
> `@downloadURL` des Skripts zeigen auf `main`, daher führt die
> Raw-Installations-URL unten immer zur neuesten Version.

## Screenshots

Das echte Userscript auf einer echten YouTube-Seite.

![Download-Menü auf einem Video geöffnet](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Download-Menü** — ein Menü speichert das pausierte Bild, das Vorschaubild, das Video in jeder von YouTube angebotenen Qualität oder die Tonspur.

| | |
|---|---|
| ![Formatliste mit Qualitäten und einer reinen Audiozeile](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formate und Audio** — die Liste zeigt die Qualitäten, die YouTube wirklich liefert, mit Container und Größe, dazu eine reine Audiozeile | ![Einstellungen mit Sprache und Bildformat](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Einstellungen** — Oberflächensprache, Bildformat, Zurücksetzen und Logs kopieren |

![Download-Menü in der Shorts-Aktionsleiste](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — dasselbe Menü öffnet sich von der Aktionsleiste nach links, mit den benannten synchronisierten Tonspuren.

## Schnellinstallation

1. Installiere einen Userscript-Manager — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) oder
   [ScriptCat](https://scriptcat.org/).
2. Öffne die Installations-URL unten; der Manager bietet die Installation an.

**Installations-URL (GitHub — neueste):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Installation über URL (Dashboard)

| Manager | Pfad |
|---------|------|
| Tampermonkey | Dashboard → **Dienstprogramme** → **Von URL installieren** |
| Violentmonkey | Dashboard → **+** → **Von URL installieren** |
| ScriptCat | Installiere die [Erweiterung](https://scriptcat.org/), dann **Von URL installieren** mit der Raw-URL |

### Manuelle Installation

1. Öffne die gebaute [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) (oder führe nach dem Klonen `npm run build` aus).
2. Kopiere die gesamte Datei.
3. Erstelle in deinem Manager ein neues Skript, füge den Code ein und speichere.

## Aktualisierungen

Der Header enthält `@updateURL` und `@downloadURL`, die auf die Raw-Dateien auf
`main` zeigen, daher aktualisieren unterstützte Manager das Skript automatisch.
Veröffentlichungsschritte für Maintainer:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Verwendung

- **Normales Video und Livestream.** Die runde Download-Schaltfläche erscheint
  zweimal: in der Aktionsleiste unter dem Video — neben **Teilen**,
  **Speichern** und YouTubes eigener Download-Schaltfläche, im gleichen tonalen
  Stil — und in der rechten Steuerleiste des Players, links vom Zahnrad. Beide
  öffnen dasselbe Menü (unter bzw. über der Schaltfläche). Fehlt die
  Aktionsleiste, bleibt die Schaltfläche im Player; fehlen beide Leisten,
  schwebt sie oben rechts im Player.
- **Shorts.** Die Schaltfläche erscheint in der Aktionsleiste rechts; ändert sich
  das Markup, weicht sie auf eine schwebende Schaltfläche neben dem Player aus.
  Das Menü öffnet sich links.
- **Bild.** Pausiere das Video, öffne das Menü und wähle **Bild speichern**. Die
  Kopieren-Schaltfläche daneben legt ein PNG in die Zwischenablage.
- **Qualität.** Die Liste zeigt die tatsächlich verfügbaren Formate: Auflösung,
  Container und Größe. Eine Einzeldatei-Zeile lädt direkt herunter; gibt es eine
  Höhe nur als getrennte DASH-Spuren, führt eine Zusammenführungszeile sie im
  Browser zu einer MP4 zusammen, und zwar nur dann, wenn es für diese Höhe keine
  abspielbare Einzeldatei gibt. Hat das Video mehrere Audiosprachen, nennt der
  Hinweis der progressiven Zeile sie, und ein Klick fragt, welche gespeichert
  werden soll; eine progressive Datei wird dabei mit der gewählten Spur neu
  zusammengeführt.
- **Abbrechen.** Während eines Downloads zeigt die Zeile Fortschritt und eine
  Abbrechen-Schaltfläche. Das Schließen des Menüs unterbricht den Download nicht.

- Alle Oberflächentexte und Beschriftungen der Schaltfläche folgen der
  Oberflächensprache, auch nach einer Einstellungsänderung — ohne Neuladen. Das
  Menü ist ein normales Dialogfeld: `Tab` und die Pfeiltasten bewegen, `Enter`
  führt einen Eintrag aus, `Esc` schließt es und gibt den Fokus an die
  Schaltfläche zurück, die es geöffnet hat.

## Funktionen

### Ein Menü, vier Dinge zum Speichern

Das Menü ist danach gruppiert, was sich speichern lässt, und eine Gruppe
erscheint nur, wenn sie etwas anzubieten hat:

- **Aktuelles Bild** — vom `<video>`-Element in seiner Wiedergabeauflösung auf
  ein Canvas gezeichnet und mit der Zeit des Bildes im Dateinamen gespeichert
  (zum Beispiel `Titel [Bild 01-02-03].png`), sodass mehrere Bilder aus einem
  Video einander nie überschreiben. PNG ist verlustfrei; JPEG ist kleiner und
  nutzt die Qualität aus den Einstellungen. Die **Kopieren**-Schaltfläche daneben
  legt ein PNG in die Zwischenablage (die asynchrone Zwischenablage akzeptiert
  PNG zuverlässig), mit einem HTML-Fallback für ältere Manager.
- **Vorschaubild** — das größte in der Player-Antwort aufgeführte Vorschaubild;
  ist die Antwort nicht verfügbar, probiert das Skript die üblichen Namen
  `maxresdefault`, `sddefault`, `hqdefault`, `mqdefault` und `default` in dieser
  Reihenfolge und behält das erste, das lädt. Die **Kopieren**-Schaltfläche daneben
  legt das Bild als PNG in die Zwischenablage und wandelt dabei das von YouTube
  gelieferte JPEG um.
- **Video** — jedes progressive Format bis 720p, eine Zeile pro Qualität und
  Container, plus Zusammenführungsoptionen für Höhen, die es nur als DASH-Spuren
  gibt. Jede Zeile nennt ihre eigene Auflösung, ihren Container und ihre Größe.
  Hat das Video mehrere Audiosprachen, nennt der Hinweis der Zeile sie; ein Klick
  listet die Spuren vor dem Download auf: zuerst die Sprache der Oberfläche, dann
  die Standardtonspur — bei einer zusammengeführten Paarung wie bei einer
  progressiven Datei.
- **Audio** — die beste `audio/mp4`-Spur (AAC) als M4A, mit derselben Auswahl,
  wenn das Video mehrere Sprachen hat.

Optionen, die nicht funktionieren können, werden trotzdem angezeigt — deaktiviert,
mit einer einzeiligen Begründung — nie stillschweigend ausgeblendet.

### Zusammenführen im Browser

YouTube liefert 720p nur als getrennte H.264-Video- und AAC-Audiospuren. Wird
eine Zusammenführungszeile gewählt, dann:

1. lädt das Skript beide Spuren mit Range-Anfragen in 2-MB-Blöcken über vier
   Verbindungen herunter und meldet den gemeinsamen Fortschritt;
2. führt es sie mit [`mp4box.js`](https://github.com/gpac/mp4box.js) zu einer MP4
   zusammen — kein `ffmpeg.wasm`, kein Server; die Einträge `avcC` und `esds`
   werden aus den Quellspuren kopiert, sodass die Ausgabe in Browsern und
   Playern nativ abspielbar ist;
3. prüft es, ob das Ergebnis eine `moov`- und eine `mdat`-Box enthält und
   mindestens 1 KB groß ist, bevor es an den Browser geht — eine abgeschnittene
   Datei ist ein Fehler, kein Download.

### Downloads, die YouTubes Link-Richtlinie überstehen

`googlevideo.com` antwortet auf einen einfachen GET mit `403`, gibt pro
signierter URL nur wenige Megabyte heraus und verlangt zunehmend ein PO-Token
oder liefert nur SABR-Stubs. Das Skript behandelt das wie der Player:

- jede Medienanfrage ist eine ausdrückliche `Range`-Anfrage; eine
  `bytes=0-1`-Probe ermittelt die genaue Länge und ob Bereiche respektiert
  werden;
- die genaue signierte URL, die der Player selbst verwendet hat, wird
  wiederverwendet — ihr `n`-Parameter ist bereits gelöst und ihr PO-Token bereits
  angehängt;
- funktioniert eine signierte URL mitten im Download nicht mehr, setzt derselbe
  Block an derselben Position mit einer frischen URL vom Player fort, sodass
  nichts verworfen wird und der Fortschritt nie zurückspringt;
- bietet die Seite nur SABR-Stubs, wird der Player über geprüfte Ersatzclients
  (TVHTML5, Android VR, visionOS, iOS Producer, Android) gefragt und die erste
  Antwort mit direkten URLs verwendet;
- ein abgelehnter progressiver Stream weicht auf das adaptive Paar derselben
  Höhe aus und wird zusammengeführt, wobei Qualität und Audio erhalten bleiben.

### Eine nativ wirkende Oberfläche

- Das Menü wird in einem Shadow Root gerendert, daher können YouTube-Stile nicht
  hinein- und unsere nicht hinausgelangen.
- Die Farben folgen YouTubes hellem und dunklem Theme, mit 12-px-Flächen,
  8-px-Zeilenhervorhebungen, 24-px-Symbolen und den Akzenten `#065fd4` /
  `#3ea6ff`.
- Öffnen und Schließen werden von der Schaltfläche aus animiert (nach oben, unten
  oder links); Abschnitte steigen nacheinander auf; `prefers-reduced-motion`
  deaktiviert alles davon.
- Toasts sind Snackbars im YouTube-Stil mit dem Fehlercode in einem eigenen Chip.
- Fokusringe, `aria-*`-Zustand an der Schaltfläche und eine Fokusfalle machen das
  Menü per Tastatur bedienbar.

## Einschränkungen

- **720p ist die Obergrenze.** Eine bewusste Grenze der ersten Versionslinie;
  höhere Auflösungen setzen auf VP9/AV1 und `n`-Drosselung, die eine andere
  Pipeline brauchen.
- Nur der Desktop-Player von `www.youtube.com` wird unterstützt. Mobile Web
  (`m.youtube.com`) nutzt eine andere Steuerleiste und wird nicht unterstützt.
- Durch `signatureCipher` geschützte Streams werden nicht unterstützt: Diese
  Zeilen sind sichtbar, aber mit einer Erklärung deaktiviert. Eine Umgehung der
  Signatur ist nicht implementiert.
- Das Zusammenführen unterstützt nur H.264 (AVC) + AAC in MP4. Bietet YouTube
  dieses Paar nicht an, bleibt ein progressiver Stream oder der
  Nur-Audio-Download.
- Bietet der Player weder frische URLs noch einen Ersatzclient mit direkten
  Links, endet der Download mit `YD-3004` statt mit einer kaputten Datei.
- DRM-, kostenpflichtige und private Videos sowie altersbeschränkte Videos sind
  nicht verfügbar.
- Bei einem laufenden Livestream lassen sich Bild und Vorschaubild speichern; die
  vollständige Videodatei entsteht erst nach dem Ende des Streams.
- Eine zusammengeführte Datei ist eine normale MP4 mit korrekten Spuren, aber
  ohne YouTubes eigene Metadaten (Kapitel, Untertitel usw.).
- Das Zusammenführen läuft im Hauptthread, daher kann das Zusammensetzen einer
  Datei von mehreren hundert Megabyte den Tab kurz einfrieren.

## Einstellungen

Öffne das Menü und wähle **Einstellungen** in der Fußzeile.

| Einstellung | Werte | Standard |
| --- | --- | --- |
| Sprache | Automatisch / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automatisch (Browsersprache) |
| Bildformat | PNG / JPEG | PNG |

- **Automatisch** folgt den bevorzugten Sprachen des Browsers und nutzt die
  erste mit einem Wörterbuch (`de-AT` → Deutsch, `pt-BR` → Portugiesisch,
  `es-419` → Spanisch); eine nicht unterstützte Sprache fällt auf Englisch
  zurück. Die Sprachauswahl ist ein Dropdown, das jede Sprache in ihrer eigenen
  Bezeichnung zeigt.
- Eine Einstellungsänderung wirkt sofort und wird unter `yd_settings_v1` in
  `localStorage` gespeichert; es gibt nichts zu bestätigen.
- **Auf Standard zurücksetzen** fragt nichts und stellt beide Einstellungen
  wieder her.
- **Protokolle kopieren** kopiert einen bereinigten Diagnosebericht (siehe
  unten). Signierte URL-Parameter erscheinen darin nie.

Künftige Einstellungen folgen derselben Regel: Unbekannte Schlüssel werden beim
Laden, Speichern und Zurücksetzen verworfen, ungültige Werte durch Standardwerte
ersetzt, sodass ein alter oder handbearbeiteter Speichereintrag das Menü nie
kaputt machen kann.

## Fehlercodes

Jede Meldung wird zusammen mit ihrem Code als Toast angezeigt, damit ein Bericht
den genauen Fehler nennen kann.

| Code | Bedeutung |
| --- | --- |
| `YD-1001` | Interner Ereignisbus fehlgeschlagen |
| `YD-1002` / `YD-1003` | Speicher oder Einstellungen nicht verfügbar |
| `YD-1101` | Navigationstracking fehlgeschlagen |
| `YD-2001` / `YD-2002` | Player-Daten konnten nicht gelesen werden |
| `YD-2101` / `YD-2102` | Keine Formate / Stream ist signaturgeschützt |
| `YD-3001` / `YD-3002` | HTTP- oder Netzwerkfehler |
| `YD-3003` | Der Browser konnte die Datei nicht speichern |
| `YD-3004` | YouTube hat die Medienanfrage abgelehnt (403) |
| `YD-4101` | Der Browser hat den Zugriff auf das Videobild blockiert |
| `YD-4102` | Das Bild konnte nicht in die Zwischenablage kopiert werden |
| `YD-5101` / `YD-5102` | Zusammenführungsfehler / nicht unterstützte Codecs |

## Diagnose

**Einstellungen → Protokolle kopieren** legt einen Bericht in die Zwischenablage:
Version, Uhrzeit, Seite (nur `v=<id>`), User-Agent, Userscript-Manager, die
Einstellungen und die letzten 400 Protokolleinträge — Quelle der Player-Antwort,
jede Anfrage an einen Ersatzclient, die Range-Probe, jeder Block,
URL-Erneuerungen, Zusammenführungen, Speicherungen und Fehler mit ihren Codes.

Der Bericht ist sicher zum Weitergeben: Von einer Medien-URL bleiben nur Host,
`itag` und `mime`, sodass `pot`, `expire` und `n` den Browser nie verlassen.

Für Konsolendetails führe `localStorage.setItem('yd_debug', '1')` aus und lade
neu; `debug`/`info`-Zeilen werden dann zusätzlich in der Konsole ausgegeben.
`warn`/`error` werden immer ausgegeben. Entferne den Schlüssel mit
`localStorage.removeItem('yd_debug')`.

## Entwicklung

```bash
npm install
npm run dev            # Vite + Hot Reload für das Userscript
npm run lint           # statische Prüfungen (ESLint)
npm test               # Unit- und Integrationstests (node:test)
npm run check:i18n     # alle Wörterbücher passen zu den englischen Schlüsseln
npm run check:version  # Version in constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES passt zu den installierten Paketen
npm run build          # Lint + dist/ + eine Kopie im Repository-Stamm
npm run verify:artifacts
npm run ci             # alles oben der Reihe nach
```

Die Version muss bei jeder sichtbaren Änderung an vier Stellen gleichzeitig
erhöht werden — `src/core/constants.js`, `package.json`, `package-lock.json` und
`CHANGELOG.md` — sonst schlägt `npm run ci` bei `check:version` fehl.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
ES-Module und [`mp4box.js`](https://github.com/gpac/mp4box.js). Die Tests nutzen
das eingebaute `node:test`; der Integrationstest für das Zusammenführen braucht
`ffmpeg`/`ffprobe` in `PATH` und wird ohne sie übersprungen.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Modulkarte und Datenfluss.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — Bauen, lokales Testen, Debuggen,
  manuelle Checkliste und Veröffentlichung.
- [CONTRIBUTING.md](CONTRIBUTING.md) — Regeln und der Pull-Request-Prozess.
- [AGENTS.md](AGENTS.md) — Anweisungen für KI-Agenten, die im Repository
  arbeiten.

## Lizenz

[MIT](LICENSE) © 2026 NemoKing1210. Gebündelte Abhängigkeiten sind mit ihren
Hinweisen in [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES) aufgeführt.

Dieses Projekt ist nicht mit YouTube oder Google verbunden. Lade nur Inhalte
herunter, für die du die Rechte hast.
