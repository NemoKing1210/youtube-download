# Security Policy

YouTube Download is a userscript that runs inside `www.youtube.com` with the
privileges of the visitor's own session. It is not affiliated with YouTube or
Google. This page explains how to report a security problem and what the project
treats as in scope.

## Supported versions

Only the newest release on `main` is supported. The script auto-updates from
`main` through `@updateURL` / `@downloadURL`, so fixes ship in the next release
and there are no maintenance branches for older versions. If you are running an
older build, update first and check whether the issue still reproduces.

## Reporting a vulnerability

Please do **not** open a public issue for a security problem.

1. Use GitHub's private vulnerability reporting: open the repository's
   **Security** tab and choose **Report a vulnerability**. The report, the
   discussion and the fix stay private until an advisory is published.
2. If that form is unavailable, open a minimal public issue saying only that you
   have a security report and asking for a private channel — no details, no
   proof of concept, no affected URLs.

Useful in the report:

- the script version (shown in the menu footer) and the userscript manager
  (Tampermonkey, Violentmonkey, ScriptCat, …) plus the browser;
- the page type where it reproduces (a watch page, a live stream, Shorts);
- step-by-step reproduction and, where possible, a minimal proof of concept;
- the impact you expect — what an attacker gains that they did not have before.

## What to expect

- Acknowledgement of the report within **7 days**.
- An initial assessment within **30 days**, including whether it is in scope and
  a rough timeline for a fix.
- A fix released as the next version, with a `CHANGELOG.md` entry that describes
  the problem without publishing an exploit.

## Threat model

The script runs in the page context of YouTube and uses:

- `GM_xmlhttpRequest` — requests to `youtube.com`, `googlevideo.com` and
  `i.ytimg.com` for player data, media and thumbnails;
- `GM_download` / `GM_setClipboard` — fallbacks for saving a file and copying a
  frame or the diagnostics log;
- `unsafeWindow` — reading `ytInitialPlayerResponse`, `ytcfg` and the player
  object that YouTube itself keeps in memory.

It also reads and parses the page's own player data, and it may send player
requests that mimic YouTube's own clients to obtain direct stream URLs. No data
is sent to third parties and there is no telemetry. Settings live only in the
visitor's `localStorage`; the optional diagnostics report is copied to the
visitor's clipboard and is sanitized (no signed URL parameters).

The risks the project cares about:

- **Content confidentiality.** The script only talks to YouTube's own hosts and
  never uploads media, page content or credentials anywhere.
- **Link leakage.** Signed media parameters (`pot`, `expire`, `n`) must never
  appear in the diagnostics report or in the console by default.
- **Injected UI.** The menu lives in a shadow root, every injected class or id is
  prefixed with `yd-`, and code never assigns HTML strings to `innerHTML` — this
  is enforced by `test/trusted-types.test.js`.
- **No privilege escalation.** `@match`, `@grant` and `@connect` are kept to the
  minimum the feature set needs; widening them is reviewed as a security change.

## Out of scope

- Signature bypass (`signatureCipher`) and DRM are not implemented; "a video
  will not download" is a support issue, not a security one.
- Downloading content must comply with YouTube's terms and the rights to that
  content.
- Third-party userscript managers and browser extensions are outside support.
