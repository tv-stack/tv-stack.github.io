---
title: "@js-stack/hot-update"
description: Updates the web part of a TV app without a store release, as a plugin of the @js-stack/micro host.
order: 2
nav: "@js-stack/hot-update"
source: https://github.com/tv-stack/stack
---

`@js-stack/hot-update` updates the **web part** of a TV app (its JavaScript, CSS and assets) without a store release. It is a plugin of the [`@js-stack/micro`](/micro/) host: each mini app (a Module Federation remote) can get new versions from a static CDN, while the shell that the store installed stays the same.

## What it does

- **Offline first.** The store package ships a full **built-in copy** of each mini app. A new version is downloaded in the background, verified, kept in IndexedDB, and runs from the **next launch** (or at once with `applyNow()`). With no network, or a broken CDN, the app starts on the stored or built-in version.
- **Signed releases.** A release is a manifest (version, channel, minimum shell version, shared dependencies, every file with its SHA-256 and size) signed with ECDSA P-256. The app holds the public keys; the private key stays with the release job. See [Signatures and hashes](/hot-update/signatures).
- **Every chunk verified.** Not only the remote entry: every JavaScript module, CSS file and asset of the mini app runs from bytes whose hash was checked against the signed manifest. See [How every chunk is verified](/hot-update/verification).
- **Rollback.** A new version must call `markReady()` within a time limit. If it does not, or after 2 launches in a row without it, the next launch goes back to the last good version, else to the built-in one, and that version is never taken again. See [Choosing the version at launch](/hot-update/launch).
- **Compat.** A release that needs a newer shell, or newer shared singletons than the shell has, is not downloaded: the app reports "needs a store update" and keeps its version.
- **Channels, staged rollout, kill switch**, all in the signed manifest. See [Channels, rollout and kill switch](/hot-update/channels).
- **A CLI** (`hot-update`) that builds, signs and checks releases into a folder you upload to any static host, and prints the CSP the store package needs. See [Releases and the CLI](/hot-update/releases).

## What it does not update

The native shell (the store package's own code: the host page, its federation runtime and shared singletons such as `solid-js`), the app's config (Tizen `config.xml`, webOS `appinfo.json`, the Android manifest), its CSP and its permissions. Those change only with a store update. Plan the shell's CSP and the CDN origin up front (see [Platforms](/hot-update/platforms)), and check the [store policies](/hot-update/store-policies) before you rely on hot updates.

## Install

```bash
pnpm add @js-stack/hot-update @js-stack/micro
```

The `hot-update` CLI comes with the package (`pnpm exec hot-update --help`).

## Entry points and sizes

Each optional part is its own subpath, so an app pays only for what it imports:

| Import | For | Size (min+gzip) |
| --- | --- | --- |
| `@js-stack/hot-update` | the shell (host) | about 6.4 KB on top of the `@js-stack/micro` host |
| `@js-stack/hot-update/js-crypto` | engines or pages without `crypto.subtle` | about 1.9 KB more |
| `@js-stack/hot-update/node` | release scripts and the `hot-update` CLI (Node) | not shipped to the browser |

`pnpm size` in the repository measures the numbers above.

## Where to start

1. Read [How it fits together](/hot-update/how-it-works).
2. Add it to the [shell](/hot-update/shell) and set the [mini app's build](/hot-update/mini-app-build).
3. Make a [key](/hot-update/keys) and publish a [release](/hot-update/releases).
4. Set up the [platform](/hot-update/platforms) config of your store package.

To see it run, start the repository's [example](/micro/#example): its shell takes the hello mini app through `@js-stack/hot-update`, with channels that show an update, a rollback, a store update and the kill switch.
