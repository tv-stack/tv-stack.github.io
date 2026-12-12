---
title: Statuses and errors
description: Every HotUpdateStatus state and every HotUpdateError code, and what to show for each.
order: 14
---

## Statuses

`onStatus` and `status()` give `{ state, ... }`:

| `state` | Meaning |
| --- | --- |
| `idle` | No check yet. |
| `checking` | Fetching the channel's manifest. |
| `downloading` | Fetching files: `version`, `done` and `total` bytes. |
| `ready` | `version` is stored and runs at the next launch (or at `applyNow()`). |
| `up-to-date` | The channel's `version` runs already. |
| `needs-store-update` | The channel's `version` needs a newer shell (`reason.minShell`) or newer shared singletons (`reason.issues`). |
| `not-in-rollout` | The device is outside the release's rollout percent. |
| `rejected` | The channel's `version` failed to start on this device before: it is not taken again. |
| `killed` | The kill switch is on: the built-in version runs from the next launch. |
| `not-ready` | The running stored `version` missed its `readyTimeout`: the next launch rolls back. |
| `error` | The check failed (`error` is a `HotUpdateError`); nothing changed. |

```ts
createHotUpdate({
  // …
  onStatus: (status) => {
    if (status.state === "downloading") showProgress(status.done / status.total);
    if (status.state === "ready") offerRestart(status.version);
    if (status.state === "needs-store-update") askForStoreUpdate();
  },
});
```

## Errors

`HotUpdateError` has a `code`, the `app` and the `cause`:

| Code | When |
| --- | --- |
| `BAD_MANIFEST` | The manifest is not JSON, has another `format`, misses a field, has an unsafe path, or is for another app or channel. |
| `BAD_SIGNATURE` | The signature does not match, or its key id is not in `publicKeys`. |
| `STALE` | The manifest's `seq` is lower than one the device accepted on that channel (an old manifest served again). |
| `BAD_FILE` | A file's size or SHA-256 differs from the manifest (on download, or at launch with `verifyOnLaunch`). |
| `DOWNLOAD_FAILED` | The manifest or a file did not load (offline, HTTP error, CORS). |
| `NO_CRYPTO` | No `crypto.subtle` and no `crypto` option. Updates are off; the built-in copy runs without checks. |
| `STORE_FAILED` | IndexedDB failed (missing, full, broken). Updates are off; the built-in copy runs. |
| `LOAD_FAILED` | A stored version could not be made into modules (a file missing from the store). It is marked bad; the built-in copy runs in the same launch. |
| `UNVERIFIED_LOAD` | The federation runtime asked for a file of the release by URL (a classic script or a link) instead of the verified modules. |

When the mini app itself fails to load, the host's usual `MicroError` handling applies (`LOAD_FAILED`, the fallbacks of `@tv-stack/micro`: see [Errors](/stack/micro/errors)).
