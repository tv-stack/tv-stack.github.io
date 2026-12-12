---
title: "@tv-stack/micro"
description: A small layer on Module Federation for TV apps: a host loads mini apps that are built and deployed on their own, at runtime, from their manifest URL.
order: 1
nav: "@tv-stack/micro"
---

A **host** (the TV app's shell) loads **mini apps** (federation remotes) that are built and deployed on their own, at runtime, from the URL of their `mf-manifest.json`. Host and mini apps share one copy of the singletons (`solid-js`, `@solidjs/web`, `@tvui-kit/*`, ...).

## What it adds to the federation runtime

- **Host API**: register mini apps by name and manifest URL, load them, mount and unmount them (framework-free), or render them inside a Solid tree (`@tv-stack/micro/solid`). See [Host](/stack/micro/host).
- **Compat check**: a mini app that needs newer shared singletons than the host has is refused with a clear error, before any of its code is fetched. See [Compat rules](/stack/micro/compat).
- **Errors and fallbacks**: typed errors (`MicroError` with a `code`), a fallback entry per mini app or for the whole host, an `onError` hook. See [Errors](/stack/micro/errors).
- **Plugins**: one object carries the host's own hooks around a mini app load and any hook of the federation runtime (`beforeRequest`, `fetch`, `loadEntry`, `createScript`, `errorLoadRemote`, ...), so another package can rewrite URLs, serve from a local cache, verify signatures or roll back. [`@tv-stack/hot-update`](/stack/hot-update/) is such a plugin. See [Plugin hooks](/stack/micro/plugin-hooks).
- **Mini app convention**: `defineMiniApp` and an exposed `./entry` (`@tv-stack/micro/remote`). See [Mini app](/stack/micro/mini-app).
- **Build preset**: `@module-federation/vite` with the singletons filled in from package.json, a manifest, and output for Chromium 68 (`@tv-stack/micro/vite`). See [Build preset](/stack/micro/build-preset).

## When to use it

Use it when a TV app is made of parts that different teams build, test and deploy on their own schedule, while the app installed from the store stays the same: the host is built with no remotes and registers them at runtime, so a mini app is deployed (and updated) without rebuilding the host.

You may not need it for a single app built and released as one bundle: then the federation runtime (about 21 KB min+gzip) and the extra requests buy nothing.

## How it fits together

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">shell (host)</div><div class="box"><b>vite.config.js</b><span><code>microFederation({ name: "shell" })</code></span></div><div class="box"><b>src/main.tsx</b><span><code>createMicroHost({ apps: [{ name: "news", manifest }] })</code>, then <code>host.mount("news", element)</code></span></div></div>
<div class="arrow">loads at runtime</div>
<div class="lane"><div class="lane-title">news (mini app)</div><div class="box"><b>vite.config.js</b><span><code>microFederation({ name: "news", exposes: { "./entry": "./src/entry.tsx" } })</code></span></div><div class="box"><b>src/entry.tsx</b><span><code>export default defineMiniApp({ meta, mount, component })</code></span></div><div class="box"><b>vite build → static host or CDN</b><span><code>mf-manifest.json</code>, <code>remoteEntry.js</code>, <code>assets/…</code></span></div></div>
</div></div>

What one `host.mount("news", element)` does:

<ol class="steps">
<li><div class="box"><b>Fetch the manifest</b><span><code>mf-manifest.json</code> lists the mini app's files and the versions of its shared dependencies.</span></div></li>
<li><div class="box"><b>Compat check</b><span>Its shared singletons are compared with the host's; a mismatch stops here, before any code is fetched.</span></div></li>
<li><div class="box"><b>Import the code</b><span><code>remoteEntry.js</code> and the exposed <code>./entry</code>; shared singletons come from the host.</span></div></li>
<li><div class="box"><b>Mount</b><span>The entry's <code>mount(target, { props })</code> draws into the element and returns how to undo it.</span></div></li>
</ol>

## Entry points and sizes

Each optional part is its own subpath, so an app pays only for what it imports:

| Import | For | Size (min+gzip, without the federation runtime) |
| --- | --- | --- |
| `@tv-stack/micro` | the host | about 1.9 KB |
| `@tv-stack/micro/solid` | the host, to render a mini app in Solid | about 80 B more |
| `@tv-stack/micro/remote` | a mini app's entry | about 130 B (nothing of the host side) |
| `@tv-stack/micro/vite` | `vite.config.js` (Node only) | not shipped to the browser |

The federation runtime (`@module-federation/runtime`, about 21 KB min+gzip) is in every host already: the build plugin puts it there. `pnpm size` in the repository measures the numbers above.
