# YouTube Download

[English](README.md) · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · **Français** · [Italiano](README.it.md) · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

Un userscript qui ajoute à YouTube un bouton de téléchargement bien intégré.
Un seul menu enregistre l’image courante, la miniature, la vidéo (jusqu’à 720p)
ou sa piste audio — sur les vidéos classiques, les directs et les Shorts.

- **Image courante** — exactement l’image mise en pause, enregistrée en PNG ou
  JPEG, avec un bouton **Copier dans le presse-papiers** en un clic à côté.
- **Miniature** — la plus grande variante connue de la réponse du lecteur, avec
  les tailles habituelles d’`i.ytimg.com` en secours et le même bouton **Copier
  dans le presse-papiers** en un clic que l’image.
- **Vidéo** — les flux progressifs (souvent 360p) sont enregistrés directement ;
  lorsque la qualité voulue n’existe qu’en pistes DASH séparées, le script
  télécharge la vidéo et l’audio puis les fusionne en MP4 dans le navigateur. Si
  la vidéo propose plusieurs langues audio, chacun de ces chemins demande d’abord
  quelle piste enregistrer.
- **Audio seul** — la piste audio en M4A, ou en WebM lorsque YouTube ne sert
  l’audio qu’en WebM, en demandant la langue s’il y en a plusieurs.
- **Paramètres** — langue de l’interface (automatique et 10 langues), format de
  l’image, réinitialisation et **Copier les journaux** pour le diagnostic.
- Thèmes clair et sombre assortis à YouTube, animations d’ouverture et de
  fermeture, navigation au clavier, téléchargements annulables et codes d’erreur
  lisibles.

Tout s’exécute localement dans le navigateur : pas de serveur, pas d’analyse, et
aucune donnée envoyée ailleurs que dans les requêtes vers YouTube et
`googlevideo.com` dont le téléchargement lui-même a besoin.

> **État :** `1.8.1`, la première ligne de versions publiques. Le lecteur de
> bureau est pris en charge ; d’autres améliorations sont prévues. Les
> `@updateURL` / `@downloadURL` du script pointent vers `main`, donc l’URL
> d’installation brute ci-dessous mène toujours à la version la plus récente.

## Captures d’écran

Le vrai userscript sur une page YouTube en direct.

![Menu de téléchargement ouvert sur une vidéo](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Menu de téléchargement** — un seul menu enregistre l’image en pause, la miniature, la vidéo dans chaque qualité proposée par YouTube ou sa piste audio.

| | |
|---|---|
| ![Liste des formats avec les qualités et une ligne audio seule](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formats et audio** — la liste montre les qualités réellement servies par YouTube, avec conteneur et taille, plus une ligne audio seule | ![Paramètres avec la langue et le format de l’image](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Paramètres** — langue de l’interface, format de l’image, réinitialisation et copie des journaux |

![Menu de téléchargement dans la barre d’actions de Shorts](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — le même menu s’ouvre vers la gauche depuis la barre d’actions, avec les pistes audio doublées nommées.

## Installation rapide

1. Installez un gestionnaire de userscripts — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) ou
   [ScriptCat](https://scriptcat.org/).
2. Ouvrez l’URL d’installation ci-dessous ; le gestionnaire propose de
   l’installer.

**URL d’installation (GitHub — la plus récente) :**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Installer depuis une URL (tableau de bord)

| Gestionnaire | Chemin |
|---------|------|
| Tampermonkey | Tableau de bord → **Utilitaires** → **Installer depuis une URL** |
| Violentmonkey | Tableau de bord → **+** → **Installer depuis une URL** |
| ScriptCat | Installez l’[extension](https://scriptcat.org/), puis **Installer depuis une URL** avec l’URL brute |

### Installation manuelle

1. Ouvrez le [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) compilé (ou lancez `npm run build` après avoir cloné).
2. Copiez le fichier entier.
3. Dans votre gestionnaire, créez un nouveau script, collez le code et
   enregistrez.

## Mises à jour

L’en-tête contient `@updateURL` et `@downloadURL` pointant vers les fichiers
bruts de `main`, donc les gestionnaires compatibles mettent le script à jour
automatiquement. Étapes de publication pour les mainteneurs :
[docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## Utilisation

- **Vidéo classique et direct.** Le bouton rond de téléchargement apparaît deux
  fois : dans la barre d’actions sous la vidéo — à côté de **Partager**,
  **Enregistrer** et du propre bouton de téléchargement de YouTube, dans le même
  style tonal — et dans la barre de contrôles droite du lecteur, à gauche de
  l’engrenage. Les deux ouvrent le même menu (respectivement en dessous et
  au-dessus du bouton). Si la barre d’actions manque, le bouton du lecteur
  reste ; si les deux barres manquent, le bouton flotte dans le coin supérieur
  droit du lecteur.
- **Shorts.** Le bouton apparaît dans la barre d’actions de droite ; si le balisage
  change, il se rabat sur un bouton flottant à côté du lecteur. Le menu s’ouvre à
  gauche.
- **Image.** Mettez la vidéo en pause, ouvrez le menu et choisissez **Enregistrer
  l’image**. Le bouton de copie à côté place un PNG dans le presse-papiers.
- **Qualité.** La liste affiche les formats réellement disponibles : résolution,
  conteneur et taille. Une ligne de fichier unique se télécharge directement ;
  lorsqu’une hauteur n’existe qu’en pistes DASH séparées, une ligne de fusion les
  réunit en un MP4 dans le navigateur et n’est proposée que si cette hauteur n’a
  pas de version jouable en fichier unique. Si la vidéo a plusieurs langues
  audio, l’indication de la ligne progressive les énumère et un clic demande
  laquelle enregistrer ; le fichier progressif est alors refusionné avec la piste
  choisie.
- **Annuler.** Pendant un téléchargement, la ligne affiche la progression et un
  bouton d’annulation. Fermer le menu n’interrompt pas le téléchargement.

- Tous les textes de l’interface et les libellés du bouton suivent la langue
  choisie, même après un changement de paramètre — sans rechargement. Le menu est
  une boîte de dialogue classique : `Tab` et les flèches déplacent, `Enter`
  exécute un élément, `Esc` le ferme et rend le focus au bouton qui l’a ouvert.

## Fonctionnalités

### Un menu, quatre choses à enregistrer

Le menu est regroupé par ce qu’il est possible d’enregistrer, et un groupe
n’apparaît que lorsqu’il a quelque chose à proposer :

- **Image courante** — dessinée depuis l’élément `<video>` sur un canvas à sa
  résolution de lecture et enregistrée avec l’heure de l’image dans le nom du
  fichier (par exemple `Titre [image 01-02-03].png`), pour que plusieurs images
  d’une même vidéo ne s’écrasent jamais. Le PNG est sans perte ; le JPEG est plus
  petit et utilise la qualité des paramètres. Le bouton **Copier** à côté place un
  PNG dans le presse-papiers (le presse-papiers asynchrone accepte le PNG de
  façon fiable), avec un secours HTML pour les anciens gestionnaires.
- **Miniature** — la plus grande miniature indiquée dans la réponse du lecteur ;
  si la réponse est indisponible, le script essaie les noms habituels
  `maxresdefault`, `sddefault`, `hqdefault`, `mqdefault` et `default` dans cet
  ordre et garde le premier qui se charge. Le bouton **Copier** à côté place
  l’image dans le presse-papiers en PNG, en convertissant le JPEG servi par
  YouTube.
- **Vidéo** — tous les formats progressifs jusqu’à 720p, une ligne par qualité et
  par conteneur, plus des options de fusion pour les hauteurs qui n’existent
  qu’en pistes DASH. Chaque ligne indique sa propre résolution, son conteneur et
  sa taille. Si la vidéo a plusieurs langues audio, l’indication de la ligne les
  énumère et un clic les liste avant le téléchargement : la langue de l’interface
  d’abord, puis la piste par défaut — pour une paire fusionnée comme pour un
  fichier progressif.
- **Audio** — la meilleure piste `audio/mp4` (AAC) en M4A, avec le même choix de
  langue lorsque la vidéo en propose plusieurs.

Les options qui ne peuvent pas fonctionner restent affichées, désactivées, avec
une raison d’une ligne — jamais masquées en silence.

### Fusion dans le navigateur

YouTube ne sert la 720p qu’en pistes séparées vidéo H.264 et audio AAC. Lorsqu’une
ligne de fusion est choisie, le script :

1. télécharge les deux pistes par requêtes de plage, en blocs de 2 Mo sur quatre
   connexions, en rapportant la progression combinée ;
2. les re-multiplexe en un seul MP4 avec
   [`mp4box.js`](https://github.com/gpac/mp4box.js) — pas de `ffmpeg.wasm`, pas de
   serveur ; les entrées `avcC` et `esds` sont copiées depuis les pistes source,
   donc la sortie se lit nativement dans les navigateurs et les lecteurs ;
3. vérifie que le résultat contient une boîte `moov` et une boîte `mdat` et fait
   au moins 1 Ko avant de le remettre au navigateur, pour qu’un fichier tronqué
   soit une erreur et non un téléchargement.

### Des téléchargements qui survivent à la politique de liens de YouTube

`googlevideo.com` répond `403` à un GET simple, ne délivre que quelques mégaoctets
par URL signée et exige de plus en plus un jeton PO ou ne sert que des stubs
SABR. Le script gère cela comme le lecteur :

- chaque requête média est une requête `Range` explicite ; une sonde `bytes=0-1`
  détermine la longueur exacte et si les plages sont respectées ;
- l’URL signée exacte utilisée par le lecteur lui-même est réutilisée : son
  paramètre `n` est déjà résolu et son jeton PO déjà attaché ;
- lorsqu’une URL signée cesse de fonctionner en cours de téléchargement, le même
  bloc reprend au même décalage avec une URL fraîche obtenue du lecteur, donc
  rien n’est perdu et la progression ne recule jamais ;
- lorsque la page ne propose que des stubs SABR, le lecteur est interrogé via des
  clients de secours vérifiés (TVHTML5, Android VR, visionOS, iOS Producer,
  Android) et la première réponse avec des URL directes est utilisée ;
- un flux progressif refusé se rabat sur la paire adaptative de la même hauteur
  et la fusionne, en conservant la qualité et l’audio.

### Une interface à l’aspect natif

- Le menu est rendu dans un shadow root, donc les styles de YouTube ne peuvent
  pas entrer et les nôtres ne peuvent pas sortir.
- Les couleurs suivent les thèmes clair et sombre de YouTube, avec des surfaces
  de 12 px, des surlignages de ligne de 8 px, des icônes de 24 px et les accents
  `#065fd4` / `#3ea6ff`.
- L’ouverture et la fermeture s’animent depuis le bouton (vers le haut, le bas ou
  la gauche) ; les sections montent en séquence ; `prefers-reduced-motion` coupe
  tout cela.
- Les toasts sont des snackbars au style YouTube avec le code d’erreur dans leur
  propre étiquette.
- Des anneaux de focus, l’état `aria-*` du bouton et un piège de focus rendent le
  menu utilisable au clavier.

## Limites

- **720p est le plafond.** Une limite assumée de la première ligne de versions ;
  les résolutions supérieures reposent sur VP9/AV1 et le bridage par `n`, qui
  demandent un autre pipeline.
- Seul le lecteur de bureau de `www.youtube.com` est pris en charge. Le web
  mobile (`m.youtube.com`) utilise une autre barre de contrôles et n’est pas
  pris en charge.
- Les flux protégés par `signatureCipher` ne sont pas pris en charge : ces lignes
  sont visibles mais désactivées avec une explication. Le contournement de
  signature n’est pas implémenté.
- La fusion ne prend en charge que H.264 (AVC) + AAC en MP4. Si YouTube ne
  propose pas cette paire, il reste un flux progressif ou le téléchargement audio
  seul.
- Si le lecteur n’offre ni URL fraîches ni client de secours avec des liens
  directs, le téléchargement se termine par `YD-3004` plutôt qu’un fichier cassé.
- Les vidéos DRM, payantes et privées, ainsi que celles soumises à une limite
  d’âge, sont indisponibles.
- Sur un direct en cours, l’image et la miniature sont enregistrables ; le fichier
  vidéo complet n’existe qu’après la fin du direct.
- Un fichier fusionné est un MP4 normal avec des pistes correctes mais sans les
  métadonnées propres à YouTube (chapitres, sous-titres, etc.).
- La fusion se fait sur le thread principal, donc assembler un fichier de
  plusieurs centaines de mégaoctets peut brièvement figer l’onglet.

## Paramètres

Ouvrez le menu et choisissez **Paramètres** dans son pied.

| Paramètre | Valeurs | Par défaut |
| --- | --- | --- |
| Langue | Automatique / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Automatique (langue du navigateur) |
| Format de l’image | PNG / JPEG | PNG |

- **Automatique** suit les langues préférées du navigateur et utilise la première
  disposant d’un dictionnaire (`de-AT` → allemand, `pt-BR` → portugais, `es-419`
  → espagnol) ; une langue non prise en charge se rabat sur l’anglais. Le
  sélecteur de langue est un menu déroulant qui affiche chaque langue sous son
  propre nom.
- Un changement de paramètre s’applique immédiatement et est enregistré dans
  `localStorage` sous `yd_settings_v1` ; il n’y a rien à confirmer.
- **Rétablir les valeurs par défaut** ne demande rien et restaure les deux
  paramètres.
- **Copier les journaux** copie un rapport de diagnostic nettoyé (voir plus bas).
  Les paramètres signés des URL n’y apparaissent jamais.

Les futurs paramètres suivent la même règle : les clés inconnues sont écartées au
chargement, à l’enregistrement et à la réinitialisation, et les valeurs invalides
sont remplacées par les valeurs par défaut, afin qu’une entrée ancienne ou
modifiée à la main ne puisse jamais casser le menu.

## Codes d’erreur

Chaque message s’affiche en toast avec son code, afin qu’un rapport puisse nommer
la panne exacte.

| Code | Signification |
| --- | --- |
| `YD-1001` | Échec du bus d’événements interne |
| `YD-1002` / `YD-1003` | Stockage ou paramètres indisponibles |
| `YD-1101` | Échec du suivi de navigation |
| `YD-2001` / `YD-2002` | Impossible de lire les données du lecteur |
| `YD-2101` / `YD-2102` | Aucun format / flux protégé par signature |
| `YD-3001` / `YD-3002` | Erreur HTTP ou réseau |
| `YD-3003` | Le navigateur n’a pas pu enregistrer le fichier |
| `YD-3004` | YouTube a refusé la requête média (403) |
| `YD-4101` | Le navigateur a bloqué l’accès à l’image de la vidéo |
| `YD-4102` | Impossible de copier l’image dans le presse-papiers |
| `YD-5101` / `YD-5102` | Erreur de fusion / codecs non pris en charge |

## Diagnostic

**Paramètres → Copier les journaux** place dans le presse-papiers un rapport avec
la version, l’heure, la page (seulement `v=<id>`), l’user agent, le gestionnaire
de userscripts, les paramètres et les 400 dernières entrées du journal : source
de la réponse du lecteur, chaque requête vers un client de secours, la sonde de
plages, chaque bloc, les renouvellements d’URL, les fusions, les enregistrements
et les erreurs avec leurs codes.

Le rapport peut être transmis sans risque : d’une URL média seuls l’hôte,
l’`itag` et le `mime` sont conservés, donc `pot`, `expire` et `n` ne quittent
jamais le navigateur.

Pour plus de détails dans la console, exécutez
`localStorage.setItem('yd_debug', '1')` et rechargez ; les lignes `debug`/`info`
s’affichent alors aussi dans la console. `warn`/`error` s’affichent toujours.
Supprimez la clé avec `localStorage.removeItem('yd_debug')`.

## Développement

```bash
npm install
npm run dev            # Vite + rechargement à chaud du userscript
npm run lint           # vérifications statiques (ESLint)
npm test               # tests unitaires et d’intégration (node:test)
npm run check:i18n     # tous les dictionnaires correspondent aux clés anglaises
npm run check:version  # version dans constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES correspond aux paquets installés
npm run build          # lint + dist/ + une copie à la racine du dépôt
npm run verify:artifacts
npm run ci             # tout ce qui précède, dans l’ordre
```

La version doit être incrémentée à quatre endroits simultanément à chaque
changement visible — `src/core/constants.js`, `package.json`, `package-lock.json`
et `CHANGELOG.md` — sinon `npm run ci` échoue sur `check:version`.

Stack : Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
modules ES et [`mp4box.js`](https://github.com/gpac/mp4box.js). Les tests utilisent
le `node:test` intégré ; le test d’intégration de fusion nécessite `ffmpeg` et
`ffprobe` dans le `PATH` et est ignoré sans eux.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — carte des modules et flux de
  données.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — compilation, tests locaux,
  débogage, liste manuelle et publication.
- [CONTRIBUTING.md](CONTRIBUTING.md) — règles et processus de pull request.
- [AGENTS.md](AGENTS.md) — instructions pour les agents IA travaillant dans le
  dépôt.

## Licence

[MIT](LICENSE) © 2026 NemoKing1210. Les dépendances incluses sont listées avec
leurs avis dans [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Ce projet n’est affilié ni à YouTube ni à Google. Ne téléchargez que du contenu
dont vous détenez les droits.
