---
title: Shell
description: Add hot updates to the shell (the micro host), report ready, apply a downloaded version, and every option of createHotUpdate.
order: 2
---

```ts
import { createMicroHost } from "@tv-stack/micro";
import { createHotUpdate, webCrypto } from "@tv-stack/hot-update";
import { jsCrypto } from "@tv-stack/hot-update/js-crypto";

const updates = createHotUpdate({
  app: "news", // the mini app's federation name
  url: "https://cdn.example.com/news/", // its release folder on the CDN
  channel: "production",
  builtin: "./builtin/news/", // its built-in copy in the store package
  publicKeys: { "2026-01": { kty: "EC", crv: "P-256", x: "…", y: "…" } },
  shellVersion: "1.4.0", // this store package's version
  shared: () => host.shared(), // the shell's shared singletons, for the compat check
  crypto: webCrypto() || jsCrypto, // only if some of your engines lack crypto.subtle
  onStatus: (status) => console.log("update:", status.state),
});

const host = createMicroHost({
  // The manifest URL is chosen by hot-update: any placeholder works here.
  apps: [{ name: "news", manifest: "hot-update:news" }],
  plugins: [updates.plugin],
});

const news = await host.mount("news", document.getElementById("slot"), {
  // The mini app calls this once it works (its first screen is drawn, its data loaded).
  onReady: () => updates.markReady(),
});
```

## Reporting ready

`markReady()` is the app's statement that the version works: call it when the mini app has drawn its first real screen, from the shell (after `mount` and a first render) or from the mini app through a prop as above. A version that never calls it is [rolled back](/stack/hot-update/launch).

## Applying a downloaded version now

A downloaded version runs from the next launch. Apply it at a calm moment instead:

```ts
if (updates.status().state === "ready" && userIsOnTheHomeScreen) {
  await updates.applyNow(); // reloads
}
```

## `createHotUpdate(options)` {#options}

| Option | Type | What it does |
| --- | --- | --- |
| `app` | `string` | The mini app's federation name, as registered in the host. Required. |
| `url` | `string` | Its release folder on the CDN: `<url><channel>.json` and `<url>files/…`. Required. |
| `builtin` | `string` | Its built-in release folder in the store package (relative to the page or absolute): `<builtin>builtin.json` and `<builtin>files/…`. Required. |
| `publicKeys` | `Record<string, PublicKeyJwk>` | The keys releases may be signed with, by key id. Two during a [key rotation](/stack/hot-update/keys#rotation). Required. |
| `shellVersion` | `string` | This store package's version, compared with a release's `minShell` (semver). Required. |
| `channel` | `string` | The channel to follow. Default `"production"`. |
| `shared` | record or `() => record` | The shell's shared dependencies (`() => host.shared()`), for the compat check. Default: none (only `minShell` is checked). |
| `deviceId` | `string` or `() => string \| Promise` | The id staged rollouts hash. Default: a random id made once and stored. |
| `readyTimeout` | `number` | Milliseconds a stored version has to call `markReady()`; if it does not, the next launch rolls back. Default `30000`; `0` turns the timer off. |
| `maxFailedStarts` | `number` | Launches in a row without `markReady()` after which a stored version is rolled back. Default `2`. |
| `checkOnStart` | `boolean \| number` | Check for an update right after `start()` (`true`), that many milliseconds after it, or only when you call `check()` (`false`). Default `true`. |
| `crypto` | `HotCrypto` | SHA-256 and signature checks. Default `webCrypto()` (the engine's `crypto.subtle`); `jsCrypto` from `@tv-stack/hot-update/js-crypto` without it. |
| `store` | `HotStore` | Where versions are kept. Default `indexedDbStore()` (database `tv-stack-hot-update`). |
| `read` | `(url) => Promise<Uint8Array>` | Reads a URL. Default `readUrl`: `fetch` (`cache: "no-store"`), or `XMLHttpRequest` for `file:` URLs (packaged apps). |
| `verifyOnLaunch` | `boolean` | Hash every stored file again at each launch before it runs (catches a corrupted store). Default `true`. |
| `reload` | `() => void` | How `applyNow()` restarts the app. Default `location.reload()`. |
| `onStatus` | `(status: HotUpdateStatus) => void` | Called at every status change (see [Statuses and errors](/stack/hot-update/statuses)). |
| `moduleEnv` | `ModuleEnv` | How modules are made from verified bytes. Default `blob:` URLs and `import()`. For tests. |

## The `HotUpdate` object

| Member | What it does |
| --- | --- |
| `plugin` | The micro host plugin. Pass it in `plugins`. |
| `start()` | Chooses the version of this launch and starts the update check. Runs once (the plugin calls it at the mini app's first load); resolves with the `Launch`. |
| `check()` | Fetches the channel's manifest, checks it, downloads a new version. Resolves with the resulting status. One check runs at a time. |
| `markReady()` | The running version works: it becomes the last good version, its failed-start count is reset, and versions and files nothing points at any more are deleted. |
| `applyNow()` | When a downloaded version is waiting, reloads the app (it runs at once) and resolves `true`; else resolves `false`. |
| `status()` | The current `HotUpdateStatus`. |
| `launch()` | What runs in this launch: `{ version, source: "builtin" \| "stored", rolledBack?: { from, to, reason }, applied? }`. |

## Picking the channel

A device follows one channel (`channel` option): let your app pick it, from a settings screen or a list of beta device ids. See [Channels, rollout and kill switch](/stack/hot-update/channels).
