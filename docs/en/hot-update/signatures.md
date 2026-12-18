---
title: Signatures and hashes
description: ECDSA P-256 signatures over the channel manifest, SHA-256 of every file, WebCrypto and the JavaScript fallback.
order: 9
---

- Releases are signed with **ECDSA P-256 / SHA-256**: the signature is `r` and `s` (64 bytes, base64url) over the UTF-8 bytes of the payload string. The payload is the whole channel manifest.
- Every file's SHA-256 and size are checked when it is downloaded and, by default, at each launch (`verifyOnLaunch`).
- A manifest is refused when its signature does not match or its key id is unknown (`BAD_SIGNATURE`), when it is for another app or channel or has an unsafe path (`BAD_MANIFEST`), and when its `seq` is lower than one the device accepted on that channel (`STALE`).

## WebCrypto and `crypto.subtle`

In the app, `webCrypto()` uses `crypto.subtle`. Chromium has it only in **secure contexts**: `https:`, `localhost`, and `file:` pages. Older engines, or pages served over plain `http:` from a LAN, may not have it.

## The JavaScript fallback

Pass `crypto: jsCrypto` from `@js-stack/hot-update/js-crypto`: SHA-256 and P-256 verification in JavaScript, about 1.9 KB. It needs `BigInt`, which Chromium 67 and newer have. `webCrypto() || jsCrypto` takes the engine's when there is one:

```ts
import { createHotUpdate, webCrypto } from "@js-stack/hot-update";
import { jsCrypto } from "@js-stack/hot-update/js-crypto";

const updates = createHotUpdate({
  // …
  crypto: webCrypto() || jsCrypto,
});
```

The fallback is tested against signatures made by Node, and the example runs with it (`?jscrypto`).

## Without any crypto

The built-in copy still runs (it comes with the store package), unchecked, and updates are off (`NO_CRYPTO`).
