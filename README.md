# YouTube Download

**English** · [Русский](README.ru.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Polski](README.pl.md) · [Português (Brasil)](README.pt-BR.md) · [Türkçe](README.tr.md) · [Українська](README.uk.md)

[![CI](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-download/actions/workflows/ci.yml)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-1.8.1-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-download/blob/main/CHANGELOG.md)

A userscript that adds a tidy download button to YouTube. A single menu saves
the current video frame, the thumbnail, the video (up to 720p) or its audio
track — on regular videos, live streams and Shorts alike.

- **Current frame** — exactly the paused frame, saved as PNG or JPEG, with a
  one-click **copy to clipboard** button next to it.
- **Thumbnail** — the largest variant the player response knows, with the
  well-known `i.ytimg.com` sizes as fallbacks, and the same one-click **copy to
  clipboard** action as the frame.
- **Video** — progressive streams (usually 360p) are saved directly; when the
  wanted quality is only shipped as separate DASH tracks, the script downloads
  video and audio and merges them into an MP4 in the browser. Whenever the video
  offers several audio languages, either path first asks which track to save.
- **Audio only** — the audio track as M4A, or WebM when YouTube serves the
  audio only as WebM, asking which language when the video has several.
- **Settings** — interface language (auto plus 10 languages), frame format,
  reset, and **Copy logs** for diagnostics.
- Light and dark themes matching YouTube, opening and closing animations,
  keyboard navigation, cancellable downloads and readable error codes.

Everything runs locally in the browser: no servers, no analytics, no data sent
anywhere except the requests to YouTube and `googlevideo.com` the download
itself needs.

> **Status:** `1.8.1`, the first public version line. The desktop player is
> supported; more improvements are planned. The script's `@updateURL` /
> `@downloadURL` point at `main`, so the raw install URL below is always the
> newest build.

## Screenshots

The real userscript running on a live YouTube page.

![Download menu open on a video](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/download-menu.png)

**Download menu** — one menu saves the paused frame, the thumbnail, the video in every quality YouTube serves, or its audio track.

| | |
|---|---|
| ![Format list with qualities and an audio-only row](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/quality-list.png)<br>**Formats and audio** — the list shows the qualities YouTube actually serves, with container and size, plus an audio-only row | ![Settings panel with language and frame format](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/settings-panel.png)<br>**Settings** — interface language, frame format, reset and copy logs |

![Download menu in the Shorts action rail](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/docs/screenshots/shorts-menu.png)

**Shorts** — the same menu opens to the left from the action rail, with the dubbed audio tracks named.

## Quick install

1. Install a userscript manager — [Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) or
   [ScriptCat](https://scriptcat.org/).
2. Open the install URL below; the manager offers the installation.

**Install URL (GitHub — newest):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js)

### Install from URL (dashboard)

| Manager | Path |
|---------|------|
| Tampermonkey | Dashboard → **Utilities** → **Install from URL** |
| Violentmonkey | Dashboard → **+** → **Install from URL** |
| ScriptCat | Install the [extension](https://scriptcat.org/), then **Install from URL** with the raw URL |

### Manual install

1. Open the built [`youtube-download.user.js`](https://github.com/NemoKing1210/youtube-download/blob/main/youtube-download.user.js) (or run `npm run build` after cloning).
2. Copy the whole file.
3. In your manager, create a new script, paste the code and save.

## Updates

The header carries `@updateURL` and `@downloadURL` pointing at the raw files on
`main`, so supported managers update the script automatically. Release steps for
maintainers: [docs/DEVELOPMENT.md § Releasing](docs/DEVELOPMENT.md#releasing).

## How to use

- **Regular video and live stream.** The round download button appears twice:
  in the action bar under the video — next to **Share**, **Save** and YouTube's
  own download button, in the same tonal style — and in the player's right
  control bar, left of the gear. Both open the same menu (below and above the
  button respectively). If the action bar is missing, the player button stays;
  if both bars are missing, the button floats in the player's top-right corner.
- **Shorts.** The button appears in the action rail on the right; if the markup
  changes, it falls back to a floating button beside the player. The menu opens
  to the left.
- **Frame.** Pause the video, open the menu and choose **Save frame**. The copy
  button next to it puts a PNG into the clipboard.
- **Quality.** The list shows the formats that are actually available:
  resolution, container and size. A single-file row downloads directly; when a
  height exists only as separate DASH tracks, a merge row joins them into one
  MP4 in the browser and is offered only when that height has no playable
  single-file version. If the video carries several audio languages, the
  progressive row's hint names them and clicking a row asks which one to save;
  a progressive file is then remuxed with the chosen track.
- **Cancel.** While a download runs, the row shows progress and a cancel
  button. Closing the menu does not interrupt the download.

- All interface strings and the launcher labels follow the interface language,
  including after a settings change — no reload needed. The menu is a regular
  dialog: `Tab` and the arrow keys move, `Enter` runs an item, `Esc` closes it
  and returns focus to the button that opened it.

## Features

### One menu, four things to save

The menu is grouped by what you can save, and a group only appears when it has
something to offer:

- **Current frame** — drawn from the `<video>` element onto a canvas at its
  playback resolution and saved with the frame's time in the file name (for
  example `Title [frame 01-02-03].png`), so several frames from one video never
  overwrite each other. PNG is lossless; JPEG is smaller and uses the quality
  from the settings. The **Copy** button beside it puts a PNG on the clipboard
  (the async clipboard accepts PNG reliably), with an HTML fallback for older
  managers.
- **Thumbnail** — the largest thumbnail listed in the player response; when the
  response is unavailable, the script tries the usual `maxresdefault`,
  `sddefault`, `hqdefault`, `mqdefault` and `default` names in that order and
  keeps the first that loads. The **Copy** button beside it puts the image on
  the clipboard as PNG, converting the JPEG YouTube serves.
- **Video** — every progressive format up to 720p, one row per quality and
  container, plus merge options for heights that exist only as DASH tracks.
  Each row states its own resolution, container and size. When the video has
  several audio languages, the row's hint names them and clicking it lists the
  tracks before downloading, with your interface language first and the default
  track next — for a merged pair just as for a progressive file.
- **Audio** — the best `audio/mp4` (AAC) track as M4A, with the same language
  choice when the video has several.

Options that cannot work are still shown, disabled, with a one-line reason —
never silently hidden.

### Browser-side merging

YouTube serves 720p only as separate H.264 video and AAC audio tracks. When a
merge row is chosen, the script:

1. downloads both tracks with range requests, in 2 MB chunks over four
   connections, reporting combined progress;
2. re-muxes them into one MP4 with [`mp4box.js`](https://github.com/gpac/mp4box.js)
   — no `ffmpeg.wasm`, no server; the `avcC` and `esds` entries are copied from
   the source tracks, so the output plays natively in browsers and players;
3. checks that the result has a `moov` and `mdat` box and is at least 1 KB
   before handing it to the browser, so a truncated file is an error, not a
   download.

### Downloads that survive YouTube's link policy

`googlevideo.com` answers a plain GET with `403`, hands out only a few
megabytes per signed URL, and increasingly requires a PO token or serves only
SABR stubs. The script handles this the way the player does:

- every media request is an explicit `Range` request; a `bytes=0-1` probe learns
  the exact length and whether ranges are honoured;
- the exact signed URL the player itself used is reused — its `n` parameter is
  already solved and its PO token is already attached;
- when a signed URL stops working mid-download, the same chunk continues from
  the same offset on a fresh URL obtained from the player, so nothing is
  discarded and progress never jumps back;
- when the page only offers SABR stubs, the player is asked through verified
  fallback clients (TVHTML5, Android VR, visionOS, iOS Producer, Android) and
  the first answer with direct URLs is used;
- a refused progressive stream falls back to the adaptive pair of the same
  height and merges it, preserving both quality and audio.

### A native-looking interface

- The menu renders in a shadow root, so YouTube styles cannot leak in and ours
  cannot leak out.
- Colors follow YouTube's light and dark themes, with 12 px surfaces, 8 px row
  highlights, 24 px icons and the `#065fd4` / `#3ea6ff` accents.
- Opening and closing animate from the button (up, down or left); sections
  rise in sequence; `prefers-reduced-motion` disables all of it.
- Toasts are YouTube-style snackbars with the error code in their own chip.
- Focus rings, `aria-*` state on the launcher, and a focus trap make the menu
  usable from the keyboard.

## Limitations

- **720p is the ceiling.** A deliberate limit of the first version line;
  higher resolutions rely on VP9/AV1 and `n`-throttling, which need a different
  pipeline.
- Only the desktop `www.youtube.com` player is supported. Mobile web
  (`m.youtube.com`) uses a different control bar and is not supported.
- Streams protected by `signatureCipher` are not supported: those rows are
  visible but disabled with an explanation. Signature bypass is not
  implemented.
- Merging supports H.264 (AVC) + AAC in MP4 only. If YouTube does not offer
  that pair, a progressive stream or the audio-only download is left.
- If the player offers neither fresh URLs nor a fallback client with direct
  links, the download ends with `YD-3004` rather than a broken file.
- DRM, paid and private videos, and age-restricted videos are unavailable.
- A running live stream allows saving the frame and thumbnail; the full video
  file exists only after the stream ends.
- A merged file is a normal MP4 with correct tracks but without YouTube's own
  metadata (chapters, subtitles and so on).
- Merging happens on the main thread, so assembling a file of several hundred
  megabytes can briefly freeze the tab.

## Settings

Open the menu and choose **Settings** in its footer.

| Setting | Values | Default |
| --- | --- | --- |
| Language | Auto / English / Русский / Deutsch / Español / Français / Italiano / Polski / Português (Brasil) / Türkçe / Українська | Auto (browser language) |
| Frame format | PNG / JPEG | PNG |

- **Auto** follows the browser's preferred languages and uses the first one with
  a dictionary (`de-AT` → German, `pt-BR` → Portuguese, `es-419` → Spanish); an
  unsupported language falls back to English. The language picker is a dropdown
  that shows every language in its own name.
- Changing a setting applies immediately and is saved to `localStorage` under
  `yd_settings_v1`; there is nothing to confirm.
- **Reset to defaults** asks nothing and restores both settings.
- **Copy logs** copies a sanitized diagnostic report (see below). Signed URL
  parameters never appear in it.

Settings added in the future follow the same rule: unknown keys are dropped on
load, save and reset, and invalid values are replaced with defaults, so an old
or hand-edited storage entry can never break the menu.

## Error codes

Every message is shown as a toast together with its code, so a report can name
the exact failure.

| Code | Meaning |
| --- | --- |
| `YD-1001` | Internal event bus failed |
| `YD-1002` / `YD-1003` | Storage or settings unavailable |
| `YD-1101` | Navigation tracking failed |
| `YD-2001` / `YD-2002` | Could not read the player data |
| `YD-2101` / `YD-2102` | No formats / stream is signature-protected |
| `YD-3001` / `YD-3002` | HTTP or network error |
| `YD-3003` | The browser could not save the file |
| `YD-3004` | YouTube refused the media request (403) |
| `YD-4101` | The browser blocked access to the video frame |
| `YD-4102` | Could not copy the image to the clipboard |
| `YD-5101` / `YD-5102` | Merge error / unsupported codecs |

## Diagnostics

**Settings → Copy logs** puts a report on the clipboard: the version, the time,
the page (only `v=<id>`), the user agent, the userscript manager, the settings,
and the last 400 log entries — player-response source, every fallback-client
request, the range probe, each chunk, URL refreshes, merges, saves and errors
with their codes.

The report is safe to forward: from a media URL only the host, `itag` and `mime`
are kept, so `pot`, `expire` and `n` never leave the browser.

For console detail, run `localStorage.setItem('yd_debug', '1')` and reload;
`debug`/`info` lines then also print to the console. `warn`/`error` print always.
Remove the key with `localStorage.removeItem('yd_debug')`.

## Development

```bash
npm install
npm run dev            # Vite + hot reload for the userscript
npm run lint           # static checks (ESLint)
npm test               # unit and integration tests (node:test)
npm run check:i18n     # every dictionary matches the English keys
npm run check:version  # version in constants/package.json/package-lock
npm run check:licenses # THIRD_PARTY_LICENSES matches installed packages
npm run build          # lint + dist/ + a copy in the repository root
npm run verify:artifacts
npm run ci             # all of the above in order
```

The version must be bumped in four places together on every user-visible
change — `src/core/constants.js`, `package.json`, `package-lock.json` and
`CHANGELOG.md` — otherwise `npm run ci` fails on `check:version`.

Stack: Vite 6, [`vite-plugin-monkey`](https://github.com/lisonge/vite-plugin-monkey),
ES modules and [`mp4box.js`](https://github.com/gpac/mp4box.js). Tests use the
built-in `node:test`; the merge integration test needs `ffmpeg`/`ffprobe` in
`PATH` and is skipped without them.

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — module map and data flow.
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — build, local testing, debugging,
  manual checklist and releasing.
- [CONTRIBUTING.md](CONTRIBUTING.md) — rules and the pull-request process.
- [AGENTS.md](AGENTS.md) — instructions for AI agents working in the repository.

## License

[MIT](LICENSE) © 2026 NemoKing1210. Bundled dependencies are listed with their
notices in [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

This project is not affiliated with YouTube or Google. Download only content
you have the rights to.
