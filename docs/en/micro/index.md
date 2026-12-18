---
title: "@js-stack/micro"
description: Micro-frontends on Module Federation for any JavaScript app: a host loads mini apps that are built and deployed on their own, at runtime, from their manifest URL.
order: 1
nav: "@js-stack/micro"
source: https://github.com/tv-stack/stack
---

Micro-frontends on Module Federation for any JavaScript app. A **host** (the app's shell) loads **mini apps** (federation remotes) that are built and deployed on their own, at runtime, from the URL of their `mf-manifest.json`. Host and mini apps share one copy of the framework runtime (`solid-js`, `react`, `vue`, ...). The host API is framework-free; a helper renders a mini app inside a Solid tree. TV apps turn on a preset for old engines: see [Running on TVs and old engines](/micro/old-engines).

## What it adds to the federation runtime

- **Host API**: register mini apps by name and manifest URL, load them, mount and unmount them (framework-free), or render them inside a Solid tree (`@js-stack/micro/solid`). See [Host](/micro/host).
- **Compat check**: a mini app that needs newer shared singletons than the host has is refused with a clear error, before any of its code is fetched. See [Compat rules](/micro/compat).
- **Errors and fallbacks**: typed errors (`MicroError` with a `code`), a fallback entry per mini app or for the whole host, an `onError` hook. See [Errors](/micro/errors).
- **Plugins**: one object carries the host's own hooks around a mini app load and any hook of the federation runtime (`beforeRequest`, `fetch`, `loadEntry`, `createScript`, `errorLoadRemote`, ...), so another package can rewrite URLs, serve from a local cache, verify signatures or roll back. [`@js-stack/hot-update`](/hot-update/) is such a plugin. See [Plugin hooks](/micro/plugin-hooks).
- **Mini app convention**: `defineMiniApp` and an exposed `./entry` (`@js-stack/micro/remote`). See [Mini app](/micro/mini-app).
- **Build preset**: `@module-federation/vite` with the singletons filled in from package.json and a manifest (`@js-stack/micro/vite`). `preset: "tv"` adds output for Chromium 68 and polyfills. See [Build preset](/micro/build-preset).

## When to use it

Use it when an app (a web app, a TV app, a packaged desktop app) is made of parts that different teams build, test and deploy on their own schedule, while the shell stays the same: the host is built with no remotes and registers them at runtime, so a mini app is deployed (and updated) without rebuilding the host.

You may not need it for a single app built and released as one bundle: then the federation runtime (about 21 KB min+gzip) and the extra requests buy nothing.

## With @js-stack/hot-update {#with-hot-update}

A TV app installed from a store is a **shell**: a page with a little code of its own. With `@js-stack/micro` the shell becomes a **host** that loads **mini apps** (the news screen, the player, the settings) at runtime, each built and deployed on its own. With `@js-stack/hot-update` on top, each mini app can get new versions from a CDN between store releases, safely: signed, verified, and rolled back when a version does not start.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Store package</div><div class="box"><b>Shell (host)</b><span><code>createMicroHost</code> + the <code>createHotUpdate</code> plugin</span></div><div class="box"><b>Built-in copies</b><span>one release of each mini app, so the app starts offline</span></div></div>
<div class="arrow">signed releases</div>
<div class="lane"><div class="lane-title">Static CDN</div><div class="box"><b>Channel manifests</b><span><code>production.json</code>, <code>beta.json</code>, signed with ECDSA P-256</span></div><div class="box"><b>Files by SHA-256</b><span>every chunk, CSS file and asset of every version</span></div></div>
</div><div class="caption">The shell ships with the store; mini apps update from the CDN.</div></div>

Use `@js-stack/micro` alone when you want mini apps deployed from your own servers and loaded live (no offline copy, no signatures). Add `@js-stack/hot-update` when the app must start offline, every byte that runs must be verified, and a bad version must roll itself back.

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
| `@js-stack/micro` | the host | about 1.9 KB |
| `@js-stack/micro/solid` | the host, to render a mini app in Solid | about 80 B more |
| `@js-stack/micro/remote` | a mini app's entry | about 130 B (nothing of the host side) |
| `@js-stack/micro/vite` | `vite.config.js` (Node only) | not shipped to the browser |
| `@js-stack/micro/polyfills` | the legacy polyfills' source, a string | about 380 B more (the TV preset inlines it in `index.html`) |

The federation runtime (`@module-federation/runtime`, about 21 KB min+gzip) is in every host already: the build plugin puts it there. `pnpm size` in the repository measures the numbers above.

## Try the example {#example}

The repository has a working example: the **shell** host (`examples/host`) and the **hello** mini app (`examples/hello`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` builds the packages, publishes the hello mini app's example releases and starts:

- http://localhost:5180: the shell. It shows hello twice (inside its Solid tree with `MiniApp`, and with `host.mount` into a plain element); its "missing" button shows the fallback. hello comes through `@js-stack/hot-update`: the built-in copy (1.0.0) on the first start, then 2.0.0 from the example CDN after a reload. `?channel=beta` gets 3.0.0, which never reports ready and is rolled back; `?channel=next` needs a store update; `?channel=kill` turns the kill switch on. Clear the site's data to start over as a new TV.
- http://localhost:5182: the example CDN.
- http://localhost:5181: the hello mini app's own server. The shell loads it from there, without hot-update, with `?direct`.

## Requirements {#requirements}

- The packages are ESM only and ship syntax and built-ins Chromium 68 runs, so they work in current browsers and on TVs alike. An app's own output follows its Vite config, or Chromium 68 with `preset: "tv"`.
- Node 22.12 or later and pnpm 10 to develop the repository; any bundler that understands package `exports` to use the packages (the build preset is for Vite).
- The packages are not published to npm yet.
