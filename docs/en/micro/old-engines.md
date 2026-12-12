---
title: Running on TVs and old engines
description: "The TV preset: microFederation({ preset: \"tv\" }) builds for Chromium 68 with the polyfills and the TV singletons. What CI checks, and what only a device can confirm."
order: 8
---

TV apps (webOS, Tizen and similar devices) run on old web engines: **Chromium 68** and newer for the TVs of recent years. The [build preset](/micro/build-preset) is generic by default; turn on its TV preset in the host's and every mini app's Vite config:

```js
// vite.config.js of the host
plugins: [microFederation({ name: "shell", preset: "tv" })],

// vite.config.js of a mini app
plugins: [
  microFederation({
    name: "news",
    preset: "tv",
    exposes: { "./entry": "./src/entry.tsx" },
  }),
],
```

## What `preset: "tv"` sets {#tv-preset}

- `build.target: "chrome68"` (`TV_TARGET`), unless the Vite config sets one, and the federation plugin's own scripts lowered to it.
- `LEGACY_POLYFILLS` as the first script of `index.html`. It defines what Solid 2 and the federation runtime call and Chromium 68 lacks, each only when missing (table below). A mini app runs on the host's page and needs nothing more; its own `index.html` gets them too, for running it alone.
- The TV singletons on top of the framework ones: `TV_SINGLETONS`, which are `@solidtv/solid`, `@solidtv/renderer` and `@tvui-kit/*`.

| Built-in | In Chromium since |
| --- | --- |
| `globalThis` | 71 |
| `queueMicrotask` | 71 |
| `Array.prototype.flat`, `flatMap` | 69 |
| `Object.fromEntries` | 73 |

Each part can be changed on its own. `buildTarget`, `polyfills` and `singletons` win over the preset, and without the preset each of them turns its part on alone:

```js
// The TV preset with a newer target
microFederation({ name: "shell", preset: "tv", buildTarget: "chrome79" });
// Only the polyfills, no preset
microFederation({ name: "shell", polyfills: true });
```

## The polyfills subpath {#polyfills}

The polyfills' source is its own subpath, `@js-stack/micro/polyfills`: `LEGACY_POLYFILLS`, a string for a classic script. The Vite preset loads it only when the polyfills are on, and an app that does not import it carries none of it (about 380 B min+gzip when it does). Import it to put the script on a page another way.

The package itself ships syntax Chromium 68 runs (built with `transform.target: "chrome68"`), with or without the preset. ES module remotes need `<script type="module">` and dynamic `import()`: Chromium 63 and newer.

## What CI tests

The example host and mini app of the repository use `preset: "tv"`.

- `pnpm legacy` parses every built file of the package and of the example host and mini app (federation runtime and shared chunks included) as ES2020 without optional chaining and `??` (so no top-level await, class fields or logical assignment either), scans them for built-ins newer than Chromium 68 beyond the polyfilled ones, and checks that every built `index.html` starts with the polyfills.
- `pnpm example:check` runs the built example in headless Chrome (current version): load, render, mount, unmount, fallback, shared singletons loaded once, compat refusal.

## What is not tested

Running on a real Chromium 68 or on webOS or Tizen devices. The legacy check is static: a built-in it does not list, or a call it cannot see in the text, would pass it. Try a new release on the oldest device you support.
