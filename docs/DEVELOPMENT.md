# Development

Build, test and release workflow for YouTube Download. Architecture lives in
[ARCHITECTURE.md](ARCHITECTURE.md); contributor rules and the pull-request
process live in [../CONTRIBUTING.md](../CONTRIBUTING.md).

YouTube Download is a userscript built with Vite and `vite-plugin-monkey`. The
source is vanilla-JS ESM under `src/`; the two `youtube-download.user.js` /
`youtube-download.meta.js` files at the repository root are generated build
output.

## Requirements

- Node.js 20 or newer. `.nvmrc` pins 24, `package.json` declares
  `"engines": { "node": ">=20" }`. Node 24 is what CI runs.
- npm (bundled with Node).
- A userscript manager for manual testing: Violentmonkey (recommended, it can
  track a local file) or Tampermonkey.
- Optional: `ffmpeg` and `ffprobe` in `PATH` for the merge integration test.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Installs the dev dependencies (`vite`, `vite-plugin-monkey`, `terser`, `eslint`, `globals`) and the runtime dependency bundled into the script (`mp4box`). |
| `npm run dev` | Starts the Vite dev server. `vite-plugin-monkey` serves a live copy of the script (its URLs carry the `dev:` prefix) that a manager can install and keep updated while you edit `src/`. |
| `npm run lint` | Runs ESLint over `src/`, `test/`, `scripts/` and `vite.config.js` with the recommended set plus runtime-correctness rules (undeclared names, unused code, shadowing, unsafe async patterns). Any violation fails the command and the build. |
| `npm test` | Runs every `test/*.test.js` with the built-in `node:test` runner. |
| `npm run check:i18n` | Fails when `src/i18n/en.js` and `src/i18n/ru.js` disagree on their key sets or contain empty values. |
| `npm run check:version` | Fails when `VERSION` in `src/core/constants.js`, `package.json` and both `version` fields of `package-lock.json` differ. |
| `npm run check:licenses` | Fails when `THIRD_PARTY_LICENSES` does not match the versions resolved in `package-lock.json` or misses a bundled package. |
| `npm run build` | Runs `npm run lint` first, then `vite build` into `dist/` and copies `dist/youtube-download.user.js` and `dist/youtube-download.meta.js` to the repository root. A lint error stops the build before Vite runs. |
| `npm run build:assets` | The build without the lint gate (`vite build` + copy). Used by `ci` after its own lint step; do not call it directly to bypass a violation. |
| `npm run verify:artifacts` | Hashes both root artifacts and the matching files in `dist/` (sha256) and fails when a pair differs — a byte-for-byte comparison. |
| `npm run ci` | `lint` → `test` → `check:i18n` → `check:version` → `check:licenses` → `build:assets` → `verify:artifacts`. This is the exact gate GitHub Actions runs on every push and pull request to `main`. |

`dist/` is git-ignored, but the two root userscript files are not, so a build
that changes them is committed together with the source change. Never hand-edit
them; edit `src/` and rebuild (see [../CONTRIBUTING.md](../CONTRIBUTING.md)).

## Local testing

Install the userscript once, then keep rebuilding.

### Violentmonkey

1. `npm install && npm run build`, then use the manager's **Install from file**
   action on the root `youtube-download.user.js`.
2. Enable **Track local file** before closing the install dialog, so the manager
   re-reads the file from disk.
3. Edit `src/`, run `npm run build` again and reload the page — the script
   reloads from the rebuilt file without reinstalling.

### Tampermonkey

Tampermonkey cannot track a local file, so either:

- reinstall the rebuilt `youtube-download.user.js` after each build, or
- serve the file over HTTP (e.g. `npm run dev`) and temporarily point
  `@updateURL` / `@downloadURL` at `http://localhost:…`.

Never commit a local update URL: the shipped header must keep the raw GitHub
URLs produced by `vite.config.js` (`https://raw.githubusercontent.com/…`).

## Manual test checklist

Run this before a release and after any change that touches the launcher, the
menu, the settings view, the download pipeline or the toast. All checks are on
`www.youtube.com`.

### Launcher and menu

- [ ] On a regular video the round download button sits in the action bar under
      the video, in YouTube's tonal style, and opens the menu below it.
- [ ] A second copy of the button sits in `.ytp-right-controls` (left of the
      gear) and opens the same menu above it.
- [ ] When `#top-level-buttons-computed` is absent the player-controls button
      remains and still opens the menu above it.
- [ ] When both bars are absent the button floats in the player's top-right
      corner, opens the menu below and stays visible in fullscreen.
- [ ] On a Shorts video the button sits in the action rail on the right and the
      menu opens to the left; if the rail is missing, the floating button is
      placed inside the viewport and follows a resize.
- [ ] Navigating between two videos through SPA transitions leaves exactly one
      launcher per slot (two on a watch page), closes the menu and clears toasts.
- [ ] The menu closes on an outside click, on `Esc`, and on a second click on
      the launcher; focus returns to the launcher.
- [ ] The keyboard works end to end: `Tab`/`Shift+Tab` cycle inside the menu,
      arrows and `Home`/`End` move between rows, `Enter` runs an item, focus
      rings are visible, and the launcher reports `aria-expanded`.
- [ ] The light and dark themes both look native (surface, dividers, hover,
      focus, accent), and `prefers-reduced-motion` removes the animations.
- [ ] The interface language switches without a reload between all available
      languages (check German, Spanish and Ukrainian as well as RU/EN); the
      launcher's tooltip and `aria-label` follow too.
- [ ] The language dropdown opens with a click, lists Auto plus 10 languages in
      their own names, marks the current one with a check, closes on `Escape`
      or an outside click, and arrow keys move inside the list.

### Frame and thumbnail

- [ ] Pausing and choosing **Save frame** saves exactly the paused frame as PNG;
      switching the format to JPEG saves a `.jpg` with a smaller size.
- [ ] The copy button puts an image on the clipboard and the success toast
      mentions the clipboard; the clipboard holds a real image afterwards.
- [ ] The frame file name contains the frame time and the video title.
- [ ] **Save thumbnail** saves the largest available variant and the menu shows
      its pixel size when the player response knows it.
- [ ] The thumbnail row's copy button puts the thumbnail on the clipboard as a
      real image, shows the thumbnail-copied toast, and is disabled together
      with the row when the thumbnail is unavailable.

### Video and audio

- [ ] A video with a progressive 360p stream downloads directly and plays.
- [ ] A 720p-only video downloads through the merge row; the progress passes
      through download and **Merging…**, the file plays with audio, and its
      duration matches the video.
- [ ] A 720p video with several audio tracks lists them after the merge row is
      clicked: the interface language first, the default track next, and the
      saved file contains the language that was chosen. Back/Escape return to
      the menu with focus on the merge row.
- [ ] A dubbed 360p video shows one row (not duplicates) whose hint names the
      languages; clicking it lists the tracks with the interface language
      first, and the saved MP4 speaks the language that was chosen.
- [ ] The audio-only row offers the same language list and saves the chosen
      track.
- [ ] The audio-only row saves an `.m4a` that plays.
- [ ] Cancelling mid-download stops the work, the row returns to its idle state
      and the **Download cancelled** toast appears; the menu can be closed and
      reopened without losing state.
- [ ] A long video (over 10 minutes) downloads to the end; with `yd_debug=1`
      the console shows URL refreshes without the progress rolling back.
- [ ] A stream that cannot be downloaded (a ciphered row, a refused URL) shows
      a disabled row with a reason or ends with `YD-3004` — never a broken file.

### Settings and diagnostics

- [ ] **Settings** opens from the footer, **Back** returns to the menu, and the
      version in the footer matches `src/core/constants.js`.
- [ ] Changing the language and the frame format applies immediately and
      survives a reload.
- [ ] **Reset to defaults** restores both settings and shows the saved toast.
- [ ] **Copy logs** shows **Logs copied to the clipboard**; pasting into a text
      editor gives a header with the version and page and the log entries, and
      the text contains none of `pot`, `expire` or `n=` from a media URL.
- [ ] With `yd_debug=1` the console shows `debug`/`info` lines; without it only
      warnings and errors appear.

## Debugging

Diagnostics are silent by default. Run
`localStorage.setItem('yd_debug', '1')` and reload to also print `debug` and
`info` lines to the browser console; `warn` and `error` print always. Remove the
switch with `localStorage.removeItem('yd_debug')`.

The in-memory journal (`src/core/log.js`) always records the last 400 events and
is what **Settings → Copy logs** exports. The export contains the version, time,
page (`v=<id>` only), user agent, the detected userscript manager, the current
settings and the entries; `urlInfo()` strips a media URL down to its host, `itag`
and `mime`, so signed parameters never leave the browser.

Every failure carries a stable `YD-####` code — grep the repository for the code
to jump to the throw site. The codes come from `ERR` in
`src/core/constants.js`, and `errorMessageKey` (`src/ui/menu-model.js`) maps each
to its localized toast:

| Code | Name | Meaning |
|---|---|---|
| `YD-1001` | `BUS` | A bus listener threw while handling an event. |
| `YD-1002` | `STORAGE` | Reading or writing `localStorage` failed. |
| `YD-1003` | `SETTINGS` | Settings could not be loaded or normalized. |
| `YD-1101` | `SCAN` | Navigation tracking failed. |
| `YD-2001` | `PLAYER` | The `<video>` element or player API was unavailable. |
| `YD-2002` | `RESPONSE` | No player response could be obtained. |
| `YD-2101` | `FORMATS` | The response has no downloadable formats. |
| `YD-2102` | `CIPHER` | The stream is protected by `signatureCipher`. |
| `YD-3001` | `HTTP` | An HTTP request failed with an error status. |
| `YD-3002` | `NETWORK` | A request failed at the network level. |
| `YD-3003` | `SAVE` | The browser could not save the file. |
| `YD-3004` | `DENIED` | `googlevideo.com` refused the media request (403). |
| `YD-4101` | `CAPTURE` | The browser blocked drawing the video frame. |
| `YD-4102` | `CLIPBOARD` | The image could not be copied. |
| `YD-5101` | `MUX` | The merge failed or produced an invalid MP4. |
| `YD-5102` | `MUX_UNSUPPORTED` | The tracks are not an H.264 + AAC MP4 pair. |

Settings persist under the key `yd_settings_v1` (`STORAGE_KEY` in
`src/core/constants.js`) via `localStorage`. Delete that key for a cold start:
`localStorage.removeItem('yd_settings_v1')`.

## Configuration

- `src/core/constants.js` holds the version, the error codes (`ERR`), every
  YouTube selector (`SEL`), `STORAGE_KEY` (`yd_settings_v1`), `DEBUG_KEY`
  (`yd_debug`), `MAX_HEIGHT` (720), the menu/launcher ids and classes, and the
  selectors the launcher and menu use. A YouTube markup change is edited here.
- `src/core/settings.js` owns `DEFAULT_SETTINGS` and `normalizeSettings()`; the
  defaults are `language: 'auto'`, `imageFormat: 'png'`,
  `jpegQuality: 0.92` and `fileNameTemplate: '{title} [{quality}]'`. Unknown
  keys are dropped and invalid values replaced on load, save and reset.
- `src/core/http.js` owns the range pipeline: `fetchArrayBuffer()` downloads a
  stream as bounded `Range` requests (2 MB chunks over four connections by
  default) with progress, cancellation and URL refresh on `403`; every media
  download starts with a `bytes=0-1` probe through `probeMedia()`.
- `src/core/player.js` holds `FALLBACK_CLIENTS` (TVHTML5, Android VR, visionOS,
  iOS Producer, Android) and `buildAlternateRequest()`; `alternateCookieModes()`
  decides which cookie mode to try first for each client.
- `src/core/log.js` holds `MAX_LOG_ENTRIES` (400), `urlInfo()`, `makeError()` and
  `getLogText()`; console detail follows `DEBUG_KEY`, and the manager name in the
  report comes from `GM_info.scriptHandler`.
- `src/ui/icons.js` holds the hand-drawn inline SVG set used by the menu and the
  launcher; there is no icon package.

## Releasing

1. Bump `VERSION` in `src/core/constants.js`.
2. Bump `version` in `package.json` and in both `version` fields of
   `package-lock.json` (root and `packages[""]`), or run `npm install` to
   refresh the lockfile.
3. Add the release entry to `CHANGELOG.md` (Keep a Changelog format, the actual
   date, semver patch/minor/major as appropriate).
4. Run `npm run ci` — all checks, the build and the artifact comparison must
   pass.
5. Commit the source changes together with the regenerated
   `youtube-download.user.js` and `youtube-download.meta.js`, then push a tag
   named `vX.Y.Z` that matches `package.json`.
6. The `Release` workflow (`.github/workflows/release.yml`) reruns `npm run ci`,
   refuses a tag that does not match the version, and publishes a GitHub release
   whose notes are the matching `CHANGELOG.md` section
   (`scripts/release-notes.mjs`), with both userscript files attached.

`@version` in `youtube-download.meta.js` comes from `VERSION`; never hardcode a
version in `vite.config.js`.
