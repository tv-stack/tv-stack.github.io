---
title: Build preset
description: "@tv-stack/micro/vite: @module-federation/vite with the singletons, a manifest and Chromium 68 output set for you."
order: 4
---

`@tv-stack/micro/vite` is `@module-federation/vite` with the tv-stack defaults. Use it for the host and for each mini app.

```js
// vite.config.js of the host
import { defineConfig } from "vite";
import { microFederation } from "@tv-stack/micro/vite";

export default defineConfig({
  plugins: [microFederation({ name: "shell" })],
});
```

```js
// vite.config.js of a mini app
export default defineConfig({
  base: "https://cdn.example.com/news/1.4.0/",
  plugins: [
    microFederation({
      name: "news",
      exposes: { "./entry": "./src/entry.tsx" },
    }),
  ],
});
```

## What `microFederation(options)` sets

It takes every option of `@module-federation/vite` and sets:

- `shared`: each dependency of the app's package.json that matches the singleton list, as a singleton with `requiredVersion` from package.json (for a `workspace:` range, `^` and the installed version). Entries you put in `shared` win over these. The list is `DEFAULT_SINGLETONS`: `solid-js`, `@solidjs/web`, `@solidjs/universal`, `@solidtv/solid`, `@solidtv/renderer`, `@tvui-kit/*`. Change it with `singletons`.
- `manifest: true` (emit `mf-manifest.json`), `dts: false`, `filename: "remoteEntry.js"`.
- `build.target`: `"chrome68"` (`TV_TARGET`) unless the Vite config sets one. Change it with `buildTarget`, or `false` for Vite's default.
- The scripts the federation plugin emits as plain files (the host's bootstrap) are lowered to the same target; Vite does not lower those by itself.
- `LEGACY_POLYFILLS` as the first script of `index.html` (see [Old TV engines](/stack/micro/old-engines)). `polyfills: false` leaves them out.

## Extra options

| Option | What it does |
| --- | --- |
| `singletons` | The package names (or `@scope/*` patterns) shared as singletons. Default `DEFAULT_SINGLETONS`. |
| `root` | The folder of the package.json to read. Default the current directory. |
| `buildTarget` | `build.target` when the Vite config sets none. Default `"chrome68"`; `false` for Vite's default. |
| `polyfills` | Put `LEGACY_POLYFILLS` first in `index.html`. Default `true`. |

`sharedSingletons({ root, singletons })` returns the `shared` config alone, for a config that calls `federation()` itself.

## Solid JSX

Compile it with your Solid plugin and set `oxc: { jsx: "preserve" }` in the Vite config, so Vite's own JSX transform stays out (and the federation plugin then does not look for a React-style `jsx-dev-runtime` to share). The examples in the repository do this:

```js
export default defineConfig({
  oxc: { jsx: "preserve" },
  plugins: [solid(), microFederation({ name: "shell" })],
});
```
