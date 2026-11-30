---
name: Pull request
about: Describe a focused change and what you tested
---

## What changed

<!-- One or two sentences. Link the issue when there is one. -->

## Why

<!-- The problem this solves. -->

## How it was tested

<!-- Which checks ran and where they were tried by hand. -->

- [ ] `npm run ci` passes locally
- [ ] Tried on a live video, a Shorts video and both themes (DOM changes only)
- [ ] Version bumped in all four places (user-visible change)
- [ ] `CHANGELOG.md` entry added (user-visible change)
- [ ] New strings exist in both locales; new error codes mapped
- [ ] No `innerHTML`/`outerHTML`/`insertAdjacentHTML` added

## Screenshots

<!-- Before / after for any visible change. -->
