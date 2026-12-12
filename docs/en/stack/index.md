---
title: stack
description: Mini apps and hot updates for TV apps that run on webOS, Tizen and other TV web engines, Chromium 68 and newer.
order: 0
nav: tv-stack/stack
source: https://github.com/tv-stack/stack
---

The [tv-stack/stack](https://github.com/tv-stack/stack) repository holds shared packages for TV apps: web apps that run on the engines of webOS and Tizen TVs (Chromium 68 and newer) and similar devices, usually written with Solid 2. They are published under the `@tv-stack` scope.

| Package | What it is |
| --- | --- |
| [`@tv-stack/micro`](/stack/micro/) | Mini apps on Module Federation: a host loads separately deployed mini apps from their manifest, checks their shared dependencies, mounts them, falls back when one fails, and passes the federation runtime's hooks to plugins. |
| [`@tv-stack/hot-update`](/stack/hot-update/) | Updates mini apps without a store release: signed releases from a static CDN, kept in IndexedDB, every chunk verified before it runs, applied on the next launch, rolled back when a version does not start; with a CLI to build and sign releases. |

## How the two fit together

A TV app installed from a store is a **shell**: a page with a little code of its own. With `@tv-stack/micro` the shell becomes a **host** that loads **mini apps** (the news screen, the player, the settings) at runtime, each built and deployed on its own. With `@tv-stack/hot-update` on top, each mini app can get new versions from a CDN between store releases, safely: signed, verified, and rolled back when a version does not start.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Store package</div><div class="box"><b>Shell (host)</b><span><code>createMicroHost</code> + the <code>createHotUpdate</code> plugin</span></div><div class="box"><b>Built-in copies</b><span>one release of each mini app, so the app starts offline</span></div></div>
<div class="arrow">signed releases</div>
<div class="lane"><div class="lane-title">Static CDN</div><div class="box"><b>Channel manifests</b><span><code>production.json</code>, <code>beta.json</code>, signed with ECDSA P-256</span></div><div class="box"><b>Files by SHA-256</b><span>every chunk, CSS file and asset of every version</span></div></div>
</div><div class="caption">The shell ships with the store; mini apps update from the CDN.</div></div>

Use `@tv-stack/micro` alone when you want mini apps deployed from your own servers and loaded live (no offline copy, no signatures). Add `@tv-stack/hot-update` when the app must start offline, every byte that runs must be verified, and a bad version must roll itself back.

## Try the example

The repository has a working example: the **shell** host (`examples/host`) and the **hello** mini app (`examples/hello`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` builds the packages, publishes the hello mini app's example releases and starts:

- http://localhost:5180: the shell. It shows hello twice (inside its Solid tree with `MiniApp`, and with `host.mount` into a plain element); its "missing" button shows the fallback. hello comes through `@tv-stack/hot-update`: the built-in copy (1.0.0) on the first start, then 2.0.0 from the example CDN after a reload. `?channel=beta` gets 3.0.0, which never reports ready and is rolled back; `?channel=next` needs a store update; `?channel=kill` turns the kill switch on. Clear the site's data to start over as a new TV.
- http://localhost:5182: the example CDN.
- http://localhost:5181: the hello mini app's own server. The shell loads it from there, without hot-update, with `?direct`.

## Requirements

- The packages are ESM only and ship syntax and built-ins Chromium 68 runs.
- Node 22.12 or later and pnpm 10 to develop the repository; any bundler that understands package `exports` to use the packages (the build preset is for Vite).
- The packages are not published to npm yet.
