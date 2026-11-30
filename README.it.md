# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · **Italiano** · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Un userscript che aggiunge a YouTube un pulsante di download ben integrato.
Un solo menu salva il fotogramma corrente, la miniatura, il video (fino a 720p) o
la traccia audio — su video normali, dirette e Shorts.

- **Fotogramma corrente** — esattamente il fotogramma in pausa, salvato come PNG
  o JPEG, con un pulsante **Copia negli appunti** a un clic accanto.
- **Miniatura** — la variante più grande nota alla risposta del player, con le
  dimensioni abituali di `i.ytimg.com` come riserva e lo stesso pulsante **Copia
  negli appunti** a un clic del fotogramma.
- **Video** — i flussi progressivi (di solito 360p) vengono salvati direttamente;
  quando la qualità desiderata esiste solo come tracce DASH separate, lo script
  scarica video e audio e li unisce in un MP4 nel browser. Se il video offre più
  lingue audio, entrambi i percorsi chiedono prima quale traccia salvare.
- **Solo audio** — la traccia audio come M4A, o WebM quando YouTube serve l’audio
  solo in WebM, chiedendo la lingua se ce ne sono diverse.
- **Impostazioni** — lingua dell’interfaccia (automatica più 10 lingue), formato
  del fotogramma, ripristino e **Copia log** per la diagnostica.
- Temi chiaro e scuro in stile YouTube, animazioni di apertura e chiusura,
  navigazione da tastiera, download annullabili e codici di errore leggibili.

Tutto gira localmente nel browser: nessun server, nessuna analisi e nessun dato
inviato altrove, tranne le richieste a YouTube e `googlevideo.com` necessarie al
download stesso.

> **Stato:** `1.8.1`, la prima linea di versioni pubbliche. È supportato il
> player desktop; sono previsti altri miglioramenti. `@updateURL` /
> `@downloadURL` dello script puntano a `main`, quindi l’URL di installazione
> diretto qui sotto porta sempre alla build più recente.

## Screenshot

Il vero userscript su una pagina YouTube live.

![Menu di download aperto su un video](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Menu di download** — un solo menu salva il fotogramma in pausa, la miniatura, il video in ogni qualità offerta da YouTube o la traccia audio.

| | |
|---|---|
| ![Elenco dei formati con le qualità e una riga solo audio](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formati e audio** — l’elenco mostra le qualità che YouTube serve davvero, con contenitore e dimensione, più una riga solo audio | ![Impostazioni con lingua e formato del fotogramma](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Impostazioni** — lingua dell’interfaccia, formato del fotogramma, ripristino e copia dei log |

![Menu di download nella barra delle azioni di Shorts](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — lo stesso menu si apre a sinistra dalla barra delle azioni, con le tracce audio doppiate indicate.

## Installazione rapida

1. Installa un gestore di userscript — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) o
   [ScriptCat](https://scriptcat.org/).
2. Apri l’URL di installazione qui sotto; il gestore propone l’installazione.

**URL di installazione (GitHub — la più recente):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Installazione da URL (dashboard)

| Gestore | Percorso |
|---------|------|
| Tampermonkey | Dashboard → **Utilità** → **Installa da URL** |
| Violentmonkey | Dashboard → **+** → **Installa da URL** |
| ScriptCat | Installa l’[estensione](https://scriptcat.org/), poi **Installa da URL** con l’URL diretto |

### Installazione manuale

1. Apri il [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) compilato (oppure esegui `npm run build` dopo aver clonato).
2. Copia il file intero.
3. Nel gestore crea un nuovo script, incolla il codice e salva.

## Aggiornamenti

L’intestazione contiene `@updateURL` e `@downloadURL` che puntano ai file diretti
su `main`, quindi i gestori compatibili aggiornano lo script automaticamente.
Passi di rilascio per i maintainer:
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Come si usa

- **Video normale e diretta.** Il pulsante rotondo di download compare due
  volte: nella barra delle azioni sotto il video — accanto a **Condividi**,
  **Salva** e al pulsante di download di YouTube, nello stesso stile tonale — e
  nella barra dei controlli a destra del player, a sinistra dell’ingranaggio.
  Entrambi aprono lo stesso menu (rispettivamente sotto e sopra il pulsante). Se
  manca la barra delle azioni, il pulsante nel player resta; se mancano entrambe,
  il pulsante fluttua nell’angolo in alto a destra del player.
- **Shorts.** Il pulsante compare nella barra delle azioni a destra; se il markup
  cambia, ripiega su un pulsante flottante accanto al player. Il menu si apre a
  sinistra.
- **Fotogramma.** Metti in pausa il video, apri il menu e scegli **Salva
  fotogramma**. Il pulsante di copia accanto mette un PNG negli appunti.
- **Qualità.** L’elenco mostra i formati realmente disponibili: risoluzione,
  contenitore e dimensione. Una riga a file singolo scarica direttamente; quando
  un’altezza esiste solo come tracce DASH separate, una riga di unione le
  riunisce in un MP4 nel browser e viene offerta solo se quell’altezza non ha una
  versione a file singolo riproducibile. Se il video ha più lingue audio,
  l’indicazione della riga progressiva le elenca e un clic chiede quale salvare;
  il file progressivo viene quindi riunito con la traccia scelta.
- **Annulla.** Durante un download la riga mostra il progresso e un pulsante di
  annullamento. Chiudere il menu non interrompe il download.

- Tutti i testi dell’interfaccia e le etichette del pulsante seguono la lingua
  scelta, anche dopo un cambio di impostazione, senza ricaricare. Il menu è una
  normale finestra di dialogo: `Tab` e le frecce spostano, `Enter` esegue un
  elemento, `Esc` lo chiude e restituisce il focus al pulsante che lo ha aperto.

## Funzioni

### Un menu, quattro cose da salvare

Il menu è raggruppato per ciò che si può salvare, e un gruppo compare solo quando
ha qualcosa da offrire:

- **Fotogramma corrente** — disegnato dall’elemento `<video>` su un canvas alla
  sua risoluzione di riproduzione e salvato con l’orario del fotogramma nel nome
  del file (per esempio `Titolo [fotogramma 01-02-03].png`), così più fotogrammi
  dello stesso video non si sovrascrivono mai. PNG è senza perdita; JPEG è più
  piccolo e usa la qualità delle impostazioni. Il pulsante **Copia** accanto mette
  un PNG negli appunti (gli appunti asincroni accettano PNG in modo affidabile),
  con un fallback HTML per i gestori più vecchi.
- **Miniatura** — la miniatura più grande indicata nella risposta del player; se
  la risposta non è disponibile, lo script prova i nomi abituali
  `maxresdefault`, `sddefault`, `hqdefault`, `mqdefault` e `default` in
  quest’ordine e tiene la prima che si carica. Il pulsante **Copia** accanto mette
  l’immagine negli appunti come PNG, convertendo il JPEG servito da YouTube.
- **Video** — ogni formato progressivo fino a 720p, una riga per qualità e
  contenitore, più opzioni di unione per altezze che esistono solo come tracce
  DASH. Ogni riga indica la propria risoluzione, il contenitore e la dimensione.
  Se il video ha più lingue audio, l’indicazione della riga le elenca e un clic
  le mostra prima del download: prima la lingua dell’interfaccia, poi la traccia
  predefinita — sia per una coppia unita sia per un file progressivo.
- **Audio** — la migliore traccia `audio/mp4` (AAC) come M4A, con la stessa
  scelta della lingua quando il video ne ha diverse.

Le opzioni che non possono funzionare restano visibili, disattivate, con una
motivazione di una riga — mai nascoste in silenzio.

### Unione nel browser

YouTube serve la 720p solo come tracce separate video H.264 e audio AAC. Quando
si sceglie una riga di unione, lo script:

1. scarica entrambe le tracce con richieste di intervallo, in blocchi da 2 MB su
   quattro connessioni, riportando il progresso combinato;
2. le rimultiplexa in un unico MP4 con
   [`mp4box.js`](https://github.com/gpac/mp4box.js) — niente `ffmpeg.wasm`, niente
   server; le voci `avcC` ed `esds` vengono copiate dalle tracce sorgente, così
   l’output si riproduce nativamente in browser e lettori;
3. controlla che il risultato abbia un box `moov` e uno `mdat` e sia di almeno
   1 KB prima di passarlo al browser, così un file troncato è un errore, non un
   download.

### Download che sopravvivono alla politica dei link di YouTube

`googlevideo.com` risponde `403` a un GET semplice, concede solo pochi megabyte
per URL firmato e chiede sempre più spesso un token PO o serve solo stub SABR.
Lo script lo gestisce come il player:

- ogni richiesta media è una richiesta `Range` esplicita; una sonda `bytes=0-1`
  rileva la lunghezza esatta e se gli intervalli sono rispettati;
- viene riutilizzato l’URL firmato esatto usato dal player stesso — il suo
  parametro `n` è già risolto e il suo token PO è già allegato;
- se un URL firmato smette di funzionare a metà download, lo stesso blocco
  riprende dallo stesso offset con un URL nuovo ottenuto dal player, così nulla
  viene scartato e il progresso non torna mai indietro;
- se la pagina offre solo stub SABR, il player viene interrogato tramite client
  di riserva verificati (TVHTML5, Android VR, visionOS, iOS Producer, Android) e
  viene usata la prima risposta con URL diretti;
- un flusso progressivo rifiutato ripiega sulla coppia adattiva della stessa
  altezza e la unisce, conservando qualità e audio.

### Un’interfaccia dall’aspetto nativo

- Il menu viene renderizzato in uno shadow root, quindi gli stili di YouTube non
  possono entrare e i nostri non possono uscire.
- I colori seguono i temi chiaro e scuro di YouTube, con superfici da 12 px,
  evidenziazioni di riga da 8 px, icone da 24 px e gli accenti `#065fd4` /
  `#3ea6ff`.
- Apertura e chiusura si animano dal pulsante (in alto, in basso o a sinistra);
  le sezioni salgono in sequenza; `prefers-reduced-motion` disattiva tutto.
- I toast sono snackbar in stile YouTube con il codice di errore in una propria
  etichetta.
- Anelli di focus, stato `aria-*` sul pulsante e una trappola di focus rendono il
  menu utilizzabile da tastiera.

## Limiti

- **720p è il tetto.** Un limite deliberato della prima linea di versioni; le
  risoluzioni superiori si basano su VP9/AV1 e sul throttling di `n`, che
  richiedono un’altra pipeline.
- È supportato solo il player desktop di `www.youtube.com`. Il web mobile
  (`m.youtube.com`) usa un’altra barra dei controlli e non è supportato.
- I flussi protetti da `signatureCipher` non sono supportati: quelle righe sono
  visibili ma disattivate con una spiegazione. L’aggiramento della firma non è
  implementato.
- L’unione supporta solo H.264 (AVC) + AAC in MP4. Se YouTube non offre quella
  coppia, restano un flusso progressivo o il download del solo audio.
- Se il player non offre né URL freschi né un client di riserva con link diretti,
  il download termina con `YD-3004` invece che con un file corrotto.
- I video con DRM, a pagamento e privati, così come quelli con limite di età, non
  sono disponibili.
- In una diretta in corso si possono salvare fotogramma e miniatura; il file
  video completo esiste solo al termine della diretta.
- Un file unito è un normale MP4 con tracce corrette ma senza i metadati propri
  di YouTube (capitoli, sottotitoli e così via).
- L’unione avviene sul thread principale, quindi assemblare un file di diverse
  centinaia di megabyte può bloccare brevemente la scheda.

## Impostazioni

Apri il menu e scegli **Impostazioni** nel suo piè di pagina.

| Impostazione | Valori | Predefinito |
| --- | --- | --- |
| Lingua | Automatica / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automatica (lingua del browser) |
| Formato fotogramma | PNG / JPEG | PNG |

- **Automatica** segue le lingue preferite del browser e usa la prima con un
  dizionario (`de-AT` → tedesco, `pt-BR` → portoghese, `es-419` → spagnolo); una
  lingua non supportata ripiega sull’inglese. Il selettore della lingua è un menu
  a tendina che mostra ogni lingua con il proprio nome.
- Cambiare un’impostazione si applica subito e viene salvato in `localStorage`
  sotto `yd_settings_v1`; non c’è nulla da confermare.
- **Ripristina impostazioni predefinite** non chiede nulla e ripristina entrambe
  le impostazioni.
- **Copia log** copia un rapporto diagnostico ripulito (vedi sotto). I parametri
  firmati degli URL non vi compaiono mai.

Le impostazioni future seguono la stessa regola: le chiavi sconosciute vengono
scartate al caricamento, al salvataggio e al ripristino, e i valori non validi
sono sostituiti con quelli predefiniti, così una voce vecchia o modificata a mano
non può mai rompere il menu.

## Codici di errore

Ogni messaggio è mostrato come toast insieme al suo codice, così un rapporto può
indicare il guasto esatto.

| Codice | Significato |
| --- | --- |
| `YD-1001` | Bus di eventi interno non riuscito |
| `YD-1002` / `YD-1003` | Spazio di archiviazione o impostazioni non disponibili |
| `YD-1101` | Tracciamento della navigazione non riuscito |
| `YD-2001` / `YD-2002` | Impossibile leggere i dati del player |
| `YD-2101` / `YD-2102` | Nessun formato / flusso protetto da firma |
| `YD-3001` / `YD-3002` | Errore HTTP o di rete |
| `YD-3003` | Il browser non è riuscito a salvare il file |
| `YD-3004` | YouTube ha rifiutato la richiesta media (403) |
| `YD-4101` | Il browser ha bloccato l’accesso al fotogramma del video |
| `YD-4102` | Impossibile copiare l’immagine negli appunti |
| `YD-5101` / `YD-5102` | Errore di unione / codec non supportati |

## Diagnostica

**Impostazioni → Copia log** mette negli appunti un rapporto con versione, ora,
pagina (solo `v=<id>`), user agent, gestore di userscript, impostazioni e le
ultime 400 voci del log: origine della risposta del player, ogni richiesta a un
client di riserva, la sonda degli intervalli, ogni blocco, i rinnovi degli URL, le
unioni, i salvataggi e gli errori con i loro codici.

Il rapporto è sicuro da inoltrare: di un URL media restano solo host, `itag` e
`mime`, quindi `pot`, `expire` e `n` non lasciano mai il browser.

Per maggiori dettagli in console, esegui `localStorage.setItem('yd_debug', '1')`
e ricarica; le righe `debug`/`info` vengono stampate anche in console.
`warn`/`error` vengono sempre stampati. Rimuovi la chiave con
`localStorage.removeItem('yd_debug')`.

## Sviluppo

```bash
npm install
npm run dev            # Vite + ricarica a caldo dello userscript
npm run lint           # controlli statici (ESLint)
npm test               # test unitari e di integrazione (node:test)
npm run check:i18n     # tutti i dizionari corrispondono alle chiavi inglesi
npm run check:version  # versione in constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES corrisponde ai pacchetti installati
npm run build          # lint + dist/ + una copia nella radice del repository
npm run verify:artifacts
npm run ci             # tutto quanto sopra, in ordine
```

La versione va incrementata in quattro punti insieme a ogni modifica visibile —
`src/core/constants.js`, `package.json`, `package-lock.json` e `CHANGELOG.md` —
altrimenti `npm run ci` fallisce su `check:version`.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
moduli ES e [`mp4box.js`](https://github.com/gpac/mp4box.js). I test usano il
`node:test` integrato; il test d’integrazione dell’unione richiede `ffmpeg` e
`ffprobe` nel `PATH` e viene saltato senza.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — mappa dei moduli e flusso dei
  dati.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — build, test locali, debug, lista
  manuale e rilascio.
- [CONTRIBUTING.md](CONTRIBUTING.md) — regole e processo di pull request.
- [AGENTS.md](AGENTS.md) — istruzioni per gli agenti IA che lavorano nel
  repository.

## Licenza

[MIT](LICENSE) © 2026 NemoKing1210. Le dipendenze incluse sono elencate con le
loro note in [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Questo progetto non è affiliato a YouTube o Google. Scarica solo contenuti di
cui possiedi i diritti.
