---
title: Old TV engines
description: What hot-update needs from Chromium 68, what CI tests, and what only a real device can confirm.
order: 13
---

The target is Chromium 68 and newer, like [`@tv-stack/micro`](/stack/micro/old-engines):

- The package ships syntax Chromium 68 runs and calls no built-in newer than it (`pnpm legacy`).
- `blob:` module scripts, `import()` of a `blob:` URL, IndexedDB `getAllKeys`, `TextDecoder` and WebCrypto ECDSA are in Chromium 68. `jsCrypto` needs `BigInt` (Chromium 67).

## What CI tests

Unit tests (Vitest, fake IndexedDB) for manifest verification, signatures (WebCrypto and the JavaScript fallback against Node's signatures), version selection, rollout, rollback, compat refusal, the CLI and the link rewriting.

The example in headless Chrome (current version):

- the built-in copy, the download, and a restart on the stored version from `blob:` modules with no file fetched,
- an offline start,
- a tampered manifest and a tampered file refused,
- the rollback of a version that never calls `markReady()`,
- "needs store update", the kill switch,
- the JavaScript crypto,
- both versions under the CSP of `hot-update csp`.

## What only a real device can confirm

- `blob:` module loading and `import()` of `blob:` URLs on each platform's engine,
- `crypto.subtle` in `file:` pages (Tizen) and in webOS apps,
- IndexedDB persistence across app closes, and its quota,
- `XMLHttpRequest` of the built-in copy from the package,
- the `config.xml`, `appinfo.json` and WebView settings of [Platforms](/stack/hot-update/platforms),
- the time to hash and verify a release on a slow TV.
