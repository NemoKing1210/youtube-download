# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.11.3] - 2026-12-01

### Added

- The userscript metadata now declares `@icon` with YouTube's own favicon, so
  Tampermonkey and other managers show the YouTube logo next to the script in
  their dashboard instead of a generic icon.

## [1.11.2] - 2026-12-01

### Added

- A Screenshots section in the README and all nine translations, with four
  captures of the script on a live YouTube page: the download menu, the format
  list with the audio-only row, the settings panel and the Shorts menu. The
  images live in `docs/screenshots/`.

## [1.11.1] - 2026-12-01

### Fixed

- The download icon in the player-controls button is centered again. That
  placement now renders a bare SVG instead of the action-bar spec-button
  wrapper, whose nested size wrappers pushed the icon right and down inside a
  `.ytp-button`. The action-bar and Shorts buttons keep the native markup.

## [1.11.0] - 2026-12-01

### Added

- The player's right control bar now carries a second download button, next to
  the one in the action bar under the video. Both open the same menu, so a
  download can start from either place. When the action bar is missing, the
  player button stays; the floating overlay is used only when both bars are
  absent. Launcher slots are marked with `data-yd-slot`, so re-injection never
  duplicates a button.

## [1.10.5] - 2026-11-30

### Changed

- Merge rows in the quality menu no longer repeat the
  “Video and audio will be merged in your browser” hint; the row label with
  resolution, container and size is enough. The unused `video.mergeHint`
  translation was removed from every dictionary, and the READMEs were updated.

## [1.10.4] - 2026-11-30

### Fixed

- A URL refused with `403` no longer sends the refresh back to the client that
  signed it. Menu-issued URLs are now remembered together with their client,
  so the next request goes to the next fallback client (`visionos`,
  `IOS_PRODUCER`, `ANDROID`) instead of `android-vr` handing out another dead
  URL. Previously every click repeated the same client.
- A chunk-level refresh now uses the download's signal, not the attempt's
  internal abort signal. A sibling chunk's failure used to cancel the player
  request after the first client, so the rest were never asked.
- One denied download now tries several fresh URLs in a row (up to three
  clients) instead of stopping at the first replacement.

## [1.10.3] - 2026-11-30

### Fixed

- Adaptive URLs issued by a fallback client are now fetched with that
  client's own `User-Agent`. The agent is remembered per URL, including
  refreshed URLs, and sent with every probe and chunk request.

## [1.10.2] - 2026-11-30

### Changed

- Fallback clients ask Innertube in the page's region and language (`gl`/`hl`
  from `ytcfg`) instead of hardcoded `US`/`en`.

### Added

- The diagnostic log records the `reason` behind a client's
  `UNPLAYABLE`/`LOGIN_REQUIRED` answer, and logs `captured media token` when a
  PO token is taken from a SABR request — the two facts needed to tell a
  region gate from a missing token.

## [1.10.1] - 2026-11-30

### Fixed

- A PO token found in the page's player-response URL is now captured when the
  menu opens, instead of waiting for the player to request media. On a paused
  video the token cache stayed empty, so adaptive URLs from the fallback
  clients were tried without a token and refused by `googlevideo` (the probe
  returned 2 bytes, every real range ended in `403`, and the download finished
  with `YD-3004`). The token is reused for every format of the video; only the
  token is kept, never the untested URL.
- "Copy logs" now records `player response pot captured` and
  `media url uses captured pot`, so a denied adaptive download can be told
  apart from a missing token.

## [1.10.0] - 2026-11-30

### Added

- Every adaptive height below the 720p ceiling now gets its own merge row, so
  480p — and 240p/144p when YouTube ships them as H.264/AAC — can be saved
  when it exists only as DASH tracks. Previously a single merge row was built
  at the highest mergeable height, so 720p hid 480p entirely.
- Rows are ordered by height, highest first; at one height a merge row comes
  before a disabled progressive row.

## [1.9.0] - 2026-11-30

### Changed

- 720p is now offered consistently. A page response used to count as good
  enough as soon as it carried one playable stream, so its muxed 360p hid the
  fact that 720p existed only as SABR stubs: the fallback clients were never
  asked. When the best downloadable quality is below the best quality the
  response names, the fallback clients are now asked for direct URLs and their
  adaptive tracks are merged into the page response instead of replacing it.
  The menu keeps the working 360p row and adds the mergeable 720p one.
- When one client is not enough, responses from several fallback clients are
  merged by itag, container and audio track, keeping the first copy with a
  direct URL. A track that only one client can sign is no longer lost when
  another client answers first. Collection stops at the first response that
  closes the gap, so a working 720p costs one request, not three.
- A video whose best quality really is 360p makes no extra requests: the
  fallback is asked only when the response names a quality it cannot deliver.

## [1.8.7] - 2026-11-30

### Changed

- The Shorts download button now matches the native action-rail items: a 48 px
  tonal `SizeL` circle with the download icon and a visible label underneath,
  built from YouTube's own spec-button markup and classes. It sits in the rail
  like Like and Share instead of being a 40 px circle drawn by the script.
- The label follows the interface language, and clicking it toggles the menu
  exactly like clicking the circle (it is not treated as an outside click).

## [1.8.6] - 2026-11-30

### Changed

- The download button in the watch action bar is now built from YouTube's own
  spec-button markup and classes. It matches the native Share and Download
  circle exactly (40 px tonal circle, rim light, press ripple, hover and focus
  states) instead of the slightly smaller custom-drawn 36 px button.
- The button now shows YouTube's native `tp-yt-paper-tooltip` instead of the
  browser title tooltip; its text still follows the interface language.

## [1.8.5] - 2026-11-30

### Changed

- A row that requires a chosen audio track (a progressive dub or a merged
  pair) now stops before the video is downloaded when that track is refused
  with HTTP 403, and reports it as unavailable (`YD-3005`). Previously a
  progressive row downloaded the video and saved it with its original audio —
  a silent switch to a language the user did not pick — while merged rows
  stopped anyway but showed the generic denial message. The audio track is
  fetched first, so a refused language costs a few request attempts, not tens
  of megabytes.

### Removed

- The "saved with the original audio" info toast (`toast.videoOriginalAudio`):
  a refused track is an error now, not a fallback.

## [1.8.4] - 2026-11-30

### Fixed

- A progressive video row whose dub was refused crashed with
  `logWarn is not defined` instead of saving the file: the fallback branch used
  a logger that was never imported. The muxed file is now saved with its
  original audio as intended, with an info toast.
- A regression test now runs that fallback branch end to end, so a broken
  import in it can no longer pass the suite.

## [1.8.3] - 2026-11-30

### Added

- A merged download now fetches the audio track before the video. The track is
  a few megabytes while the video can be tens of them, so an unavailable
  language fails before the large transfer has started.
- If the selected language track cannot be downloaded, a progressive video row
  now saves the file with its original audio and says so in the toast instead
  of failing the whole download after the video was already fetched.

### Fixed

- Per-chunk range parameters (`range`, `rn`, `rbum`) are now stripped from
  freshly issued media URLs too, not only from URLs captured from the player.
  A URL carrying `range` serves only that slice: the one-byte probe can pass
  while the first 2 MB chunk stalls after two bytes and the rest is refused
  with 403.

### Diagnostics

- The log records when a media URL carried chunk-range parameters, and how
  many bytes had arrived before a refused or failed range request.

## [1.8.2] - 2026-11-30

### Fixed

- A failed Range chunk no longer leaves the other chunk workers running. When
  one chunk of a media download failed, the rest kept requesting ranges and
  asking the player for fresh URLs after the attempt had already given up —
  a diagnostic log showed the refresh counter continuing past 28 for a single
  8.9 MB audio track, with roughly 250 fallback-client requests in six
  seconds. The first failure now cancels the remaining workers, while the
  original error is still the one reported.
- Chunks refused at the same moment now share one URL refresh instead of each
  sweeping every fallback client. A fresh URL that never serves a byte is
  counted as a dead client: after three such refreshes the download fails fast
  with `YD-3004` instead of repeating the whole client sweep for every chunk.

## [1.8.1] - 2026-11-30

### Fixed

- The audio-language choice now also appears when the language tracks in the
  player response exist but carry no direct URL yet (SABR-only clients). Such a
  track is resolved through the fallback clients when the download starts, so
  a 360p row no longer downloads silently with one arbitrary language in that
  case.
- A progressive row's dub choice is enabled even when only the adaptive audio
  URL is missing, and the audio-only row works the same way.

### Added

- "Copy logs" now records which progressive and adaptive audio tracks the
  player exposed, with their labels and whether a direct URL was present, to
  make a missing language choice diagnosable.

## [1.8.0] - 2026-11-30

### Added

- Audio-language choice for every video row, not only the merged 720p one. Even
  when a quality ships as a single progressive file, its row lists the language
  tracks from the adaptive response and remuxes that file with the chosen track;
  when YouTube publishes one muxed file per language, those files are offered
  directly. The interface language comes first, the default track next.
- Multi-language progressive formats are grouped into one row per quality and
  container instead of indistinguishable duplicates with the same label.
- The audio-only row offers the same language choice instead of silently saving
  one track.
- A refused progressive download that falls back to merging keeps the language
  the user picked, matched by `audioTrack.id` in the freshly fetched response.

### Fixed

- Multi-language progressive formats are no longer listed twice with the same
  label, and selecting the right language no longer depends on the itag alone
  (dubs often share one). A progressive row's chosen language is kept when the
  file has to be remuxed or its URL refreshed.

## [1.7.0] - 2026-11-30

### Added

- A last-resort launcher placement. If both the video action bar and the
  player's right control bar are missing after a YouTube markup change, the
  download button now floats in the player's top-right corner instead of
  disappearing. It lives inside the player element, so it also works in
  fullscreen, and it moves back into the native bar as soon as one appears.
- The Shorts launcher also finds its container through `#shorts-player` and
  `.html5-video-player` when the reel selectors stop matching.

## [1.6.0] - 2026-11-30

### Added

- A merged 720p download with several audio tracks now asks which track to use.
  Tracks are grouped by `audioTrack`, the interface language comes first, then
  the default track; a video with one track keeps the row a single click.
- The chosen track is preserved when a signed URL is refreshed or a refused
  progressive download falls back to merging: fresh URLs are matched by
  `audioTrack.id`, never by itag alone (different dubs often share one).

### Fixed

- Merging a multi-language video no longer picks an arbitrary audio track (the
  highest bitrate one); the original/default track was not guaranteed.

## [1.5.3] - 2026-11-30

### Added

- A **Copy** action next to **Save thumbnail**, matching the frame group: it
  downloads the largest available thumbnail and puts it on the clipboard as PNG,
  converting the JPEG YouTube serves. The action is disabled together with the
  save row and reports its own toast.

## [1.5.2] - 2026-11-30

### Changed

- The frame format options are labelled simply **PNG** and **JPEG**; the
  explanatory text in parentheses was removed.

## [1.5.1] - 2026-11-30

### Fixed

- The language dropdown no longer stretches the menu. It is a fixed-position
  popup anchored to the trigger now, opening above when there is no room below,
  so the menu keeps its height while the list still scrolls and stays inside the
  viewport.

## [1.5.0] - 2026-11-30

### Added

- Interface translations for eight more languages: German, Spanish, French,
  Italian, Polish, Portuguese (Brazil), Turkish and Ukrainian. Every dictionary
  covers the full key set, and `npm run check:i18n` now compares all locales with
  English (missing, extra and empty values).
- The README is translated into all eight new languages
  (`README.de.md`, `README.es.md`, `README.fr.md`, `README.it.md`,
  `README.pl.md`, `README.pt-BR.md`, `README.tr.md`, `README.uk.md`), with a
  language switcher on every README.
- A custom language dropdown in Settings: a globe and the current language in
  its own name, a checkmark on the selected row, an animated popup, and
  keyboard support (arrows, `Home`/`End`, `Escape` closes only the list, `Tab`
  returns to the trigger). With **Auto**, the trigger also shows the language it
  resolved to.

### Changed

- Automatic language detection now takes the first supported language from
  `navigator.languages` (`de-AT` → German, `pt-BR` → Portuguese, `es-419` →
  Spanish) instead of falling back to English for everything except `ru*`.
- Language metadata lives in `src/i18n/languages.js`; settings validation and
  auto-detection read the same list.

## [1.4.2] - 2026-11-30

### Fixed

- `YD-5101` ("no audio samples") when both tracks had already downloaded. For a
  fragmented stream mp4box reports `nb_samples = 0`, and the merge passed that
  value on as the sample-extraction batch size, so it extracted nothing. With an
  unknown count all samples are requested now; the bug showed up on the long
  audio track (23 MB) whose `moov` counter is unfilled.
- The file length comes from the `bytes=0-1` probe response, not from the
  format metadata. A fresh URL for the same `itag` can serve a different size
  (the report showed 23,098,259 bytes in metadata against 23,099,010 for the
  URL it received): planning chunks from the stale value cut off the last bytes
  and mp4box got a truncated fragment. A mismatch is written to the journal
  (`media total differs from format metadata`).

## [1.4.1] - 2026-11-30

### Fixed

- `YD-3004` when downloading a progressive stream (itag 18, 360p). The
  diagnostics log showed `googlevideo` rejecting the progressive URL while URL
  refreshes across every fallback client kept returning the same itag 18. A
  measurement confirms it: `ANDROID_VR` answers `403` for progressive itag 18
  while adaptive 136/140 answer `206`. After an explicit refusal (`401/403`)
  the progressive download now switches to the adaptive tracks of the same
  resolution (H.264 + AAC) and merges them into MP4: quality and audio are
  preserved and the user does not have to pick another row.
- `pickPlayableUrl` no longer substitutes a video-only track for a multiplexed
  stream. Such a URL would have been saved as a file without audio under the
  progressive download's name; when there is no multiplexed variant the download
  goes to the merge instead.
- The journal now records the fallback path through the page's `fetch` (the
  range probe status and the main request status): it shows whether the `Range`
  header reaches `googlevideo` in a given userscript manager.

## [1.4.0] - 2026-11-30

### Added

- A **Copy logs** button in the settings under **Reset to defaults**: it puts a
  diagnostic report on the clipboard with the version, time, page address (only
  `v=<id>`), user agent, userscript manager, settings and the last 400 journal
  entries. The report can be forwarded as is: signed media URL parameters
  (`pot`, `expire`, `n`) never enter it — a link keeps only the host, `itag` and
  `mime`.
- Every key download step is journaled: the player-response source, each
  fallback-client request (client, cookie mode, status, direct URL count), the
  `bytes=0-1` probe, range refusals with host and offset, URL refreshes per
  chunk, each media-download candidate, track sizes, merge parameters and
  result, file saving, item start/cancel/finish, and settings changes and reset.
- Errors enter the journal with their code, HTTP status, response body excerpt,
  cause and `media` diagnostics — enough to tell an IP-side refusal from the
  player not issuing fresh URLs.

### Changed

- `debug`/`info` still print to the console only with `yd_debug=1`, but are now
  always written to the journal; `warn`/`error` always print.

## [1.3.2] - 2026-11-29

### Fixed

- The progress bar reached 100% and then started over. Cause: a userscript
  manager can drop the `Range` header, and `googlevideo.com` then answers `200`
  with **the whole file** to every chunk request. Each chunk downloaded the whole
  file, failed the exact-size check, counted as a failed attempt and restarted —
  after the bar had already filled.
- A media download now always starts with a `bytes=0-1` probe. A `206` means
  ranges work and the file downloads in chunks; a `200` means the probe body is
  the whole file — it passes the same checks as a finished download and is used
  immediately without repeat downloads.
- Download progress no longer resets on the healthy path: the whole file is
  delivered with progress `1` from the first request.

## [1.3.1] - 2026-11-29

### Fixed

- YouTube fallback clients are requested in the correct cookie mode. Mobile
  clients (`ANDROID_VR`, `VISIONOS`, `IOS_PRODUCER`, `ANDROID`) are now queried
  **without** the session cookie, as yt-dlp does; with the YouTube site cookie
  they can answer these clients with SABR stubs instead of direct URLs, leaving
  nothing to download. `TVHTML5`, on the other hand, gets the cookie first
  because it works with the session. If one mode produced no direct URLs, the
  same client is re-queried in the other mode.
- `YD-3004` now carries diagnostics in the console even without `yd_debug`:
  `error.media` with the refused request host, the number of new-URL requests and
  the number of times the player issued no new URL. That separates an IP-side
  block from fallback-client refusal.

## [1.3.0] - 2026-11-29

### Fixed

- `HTTP 403` ("YouTube refused the request", `YD-3004`) for both video and
  audio. Measurements on live `googlevideo.com` found the cause: the file is
  served only for an explicit range (`Range`), while a plain GET is refused;
  also, one issued URL serves only a few megabytes and then answers `403`.
  Therefore:
  - all media requests are range requests, including when the file fits in one
    request; an unknown stream length is learned from a `bytes=0-1` probe via
    `Content-Range`;
  - a `401/403` refusal is no longer retried on the same URL — that only spends
    its limit;
  - on a refusal the download **continues from the same offset on a new URL**:
    the player is queried again, and the client that issued the refused URL is
    queried last. The final size matches the declared one. Verified on a live
    video: 26,455,880 bytes of video + 3,449,447 bytes of audio downloaded in
    full, merged into a 1280×720 MP4 (H.264 + AAC) and decoded by `ffmpeg`
    without errors.
- YouTube fallback clients updated to the current yt-dlp list: `TVHTML5` (needs
  no PO token, uses the session cookie), `ANDROID_VR 1.65.10`, `VISIONOS 1.02`,
  `IOS_PRODUCER 0.147.945` (H.264 + AAC only), `ANDROID 21.26.364`. The former
  `TVHTML5_SIMPLY_EMBEDDED_PLAYER 2.0` and `IOS 20.10.4` no longer return direct
  URLs — they return SABR stubs. Requests carry
  `X-YouTube-Client-Name`/`X-YouTube-Client-Version` and the page's
  `visitorData`.
- A fallback client's answer no longer substitutes another resolution: if the
  wanted quality is missing, the download fails instead of saving 360p under a
  720p name.
- Every usable client answer is kept, so one client's refusal does not block the
  download.

### Changed

- The range chunk size dropped to 2 MB: one URL's refusal no longer discards
  what was already downloaded or forces a full re-download.
- Download progress no longer resets when a chunk is re-requested on a new URL.

## [1.2.1] - 2026-11-29

### Fixed

- A few-byte file could be saved instead of the video. A `200` response carrying
  an error page, an empty SABR answer or a truncated body no longer counts as a
  successful download: media responses are checked by type (`video/*`,
  `audio/*`, `application/octet-stream`), by `Content-Length` and by a 1 KB
  minimum. An unsuitable candidate is skipped; if none fits, an error is shown
  instead of saving garbage.
- A stream is identified by `itag` (+ `mime`), not by `id`: every format of one
  video shares the same `id`, which could return a captured audio or other
  format URL for the video. `id` remains only an additional check.
- A SABR URL is no longer reused for downloading: a GET on such an address does
  not serve the file; only its PO token is taken from it.
- The merge result is validated: the MP4 must contain a `moov` and `mdat` box and
  be at least 1 KB; otherwise `YD-5101` instead of a broken file.
- Captured URLs of different videos no longer overwrite each other when `itag`
  matches.

## [1.2.0] - 2026-11-29

### Changed

- The menu follows YouTube's visual language: `#fff` / `#282828` surface, 12 px
  radius, 8 px row highlights, 24 px icons without chips, Roboto 14 px,
  `#065fd4` / `#3ea6ff` accents. The header holds the title and the video name,
  sections are separated by thin lines, and the footer holds settings and the
  version.
- Settings are drawn as YouTube filter chips: the selected option is inverted;
  the copy and cancel buttons are 40 px round icon buttons.
- Toasts became native snackbars: a dark bar in the light theme, a light one in
  the dark theme, without a colored stripe.
- Menu positioning uses `offsetWidth`/`offsetHeight`, so the scale animation
  does not shift the panel.

### Added

- Animations: the menu appears by scaling and moving from the button (its own
  path for the above, below and left placements), closes smoothly before being
  removed from the DOM, sections rise in a cascade, the progress row animates,
  and hover/press transitions exist.
- Focus rings on the download button, menu rows and chips for keyboard
  navigation.
- `prefers-reduced-motion` support: all menu and toast animations are disabled.

## [1.1.3] - 2026-11-29

### Fixed

- `HTTP 403` from `googlevideo.com`. The download now reuses the exact URL the
  player itself requested: its `n` parameter is already solved and its PO token
  is already attached. A token captured for one format is applied to every
  format of the same video.
- Player requests are intercepted at send time (transparent `fetch` /
  `XMLHttpRequest` wrappers) and through Resource Timing; the service
  parameters `range`, `rn` and `rbum` are stripped so the whole file can be
  requested. A token from a SABR request without an `id` is kept too.
- If the player response has only SABR stubs, or the stream answers `403`, the
  script requests fresh URLs from alternative YouTube clients (TV embedded,
  Android VR, iOS).
- A `403` refusal is shown with its own `YD-3004` code and a clear message; the
  `googlevideo` body goes to the console with `yd_debug=1`.
- An encrypted progressive stream no longer hides the available merge of the
  same resolution.
- Cancel now interrupts the thumbnail download too.
- DOM scanning no longer starves under continuous YouTube mutations: debounce
  replaced by throttling.
- The progress row says "Copy" rather than "Save frame" while copying a frame.
- Network errors keep the HTTP status and a response body excerpt for
  diagnostics.

## [1.1.2] - 2026-11-29

### Fixed

- `HTTP 403` when downloading from `googlevideo.com`. The download now retries
  after a short pause (fresh signed URLs sometimes answer `403`), attaches the
  PO token (`pot`) captured from the player's own requests, and makes a fallback
  attempt through the page's `fetch` with its `Origin`/`Referer` — the way the
  player does.
- Network errors keep the HTTP status (`error.status`) to choose a retry
  strategy and diagnose the failure precisely.
- `Referer` is supported for media requests through `GM_xmlhttpRequest`.

## [1.1.1] - 2026-11-29

### Fixed

- `YD-1001` / `TypeError: This document requires 'TrustedHTML' assignment` on
  YouTube: icons and menu elements are no longer inserted through `innerHTML`
  but built as DOM nodes (`iconElement`). The button and menu render again.
- A regression test forbids `innerHTML`, `outerHTML` and `insertAdjacentHTML` in
  the sources.

## [1.1.0] - 2026-11-29

### Changed

- The download button moved to the action bar under the video
  (`#top-level-buttons-computed`) and is styled as a native round YouTube
  button: 36×36, tonal background, filled 24×24 icon, "Download" tooltip.
- The button's spacing adapts to the container's gap or the neighbouring
  buttons' margin.
- The menu now opens downwards under the action button.
- If the action bar is unavailable, the button temporarily appears in the
  player's control bar.

## [1.0.0] - 2026-11-29

### Added

- A download button in the player control bar and in the Shorts action rail.
- A Shadow DOM menu: current frame, thumbnail, video, audio; light and dark
  themes, keyboard navigation.
- Saving the current frame as PNG/JPEG and copying it to the clipboard.
- Saving the largest available thumbnail with URL fallbacks.
- Progressive formats up to 720p with direct downloads.
- Merging DASH H.264 + AAC tracks into an MP4 with `mp4box.js` in the browser.
- Audio-only downloads as M4A/WebM.
- Parallel range requests, progress, cancellation and `YD-####` error codes.
- Settings: language (auto/en/ru), frame format, reset; stored in
  `localStorage`.
- RU/EN localization with key-parity checking in CI.
- Tracking YouTube SPA navigation and re-injecting the buttons.

### Known limitations

- Quality is capped at 720p.
- Streams with `signatureCipher` are unsupported and disabled in the menu.
- Merging supports H.264/AAC in MP4 only.

[Unreleased]: https://github.com/NemoKing1210/youtube-download/compare/v1.8.1...HEAD
[1.8.1]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.8.1
[1.8.0]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.8.0
[1.7.0]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.7.0
[1.6.0]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.6.0
[1.5.3]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.5.3
[1.5.2]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.5.2
[1.5.1]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.5.1
[1.5.0]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.5.0
[1.4.2]: https://github.com/NemoKing1210/youtube-download/releases/tag/v1.4.2
