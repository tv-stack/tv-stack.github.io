---
title: Build preset
description: "@js-stack/micro/vite: @module-federation/vite with the framework singletons and a manifest set for you, and an opt-in preset for TVs."
order: 4
---

`@js-stack/micro/vite` is `@module-federation/vite` with the js-stack defaults. Use it for the host and for each mini app, whatever the framework.

```js
// vite.config.js of the host
import { defineConfig } from "vite";
import { microFederation } from "@js-stack/micro/vite";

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

For an app that runs on TVs or other old engines, add `preset: "tv"` to both: see [Running on TVs and old engines](/micro/old-engines).

## What `microFederation(options)` sets {#sets}

It takes every option of `@module-federation/vite` and sets:

- `shared`: each dependency (or peer dependency) of the app's package.json that matches the singleton list, as a singleton with `requiredVersion` from package.json (for a `workspace:` range, `^` and the installed version). A framework the app does not depend on is not shared. Entries you put in `shared` win over these.
- The list is `DEFAULT_SINGLETONS`, framework runtimes only: `solid-js`, `@solidjs/*`, `react`, `react-dom`, `vue`. Change it with `singletons`.
- `manifest: true` (emit `mf-manifest.json`), `dts: false`, `filename: "remoteEntry.js"`.
- The scripts the federation plugin emits as plain files (the host's bootstrap) are lowered to Vite's `build.target`; Vite does not lower those by itself.

It leaves `build.target` to Vite (its default, or what your config sets) and adds no polyfills, unless you ask for them.

## Options {#options}

| Option | What it does | Default |
| --- | --- | --- |
| `preset` | `"tv"`: the defaults for TVs and old engines (see [Running on TVs and old engines](/micro/old-engines)). The options below win over it. | none |
| `singletons` | The package names (or `@scope/*` patterns) shared as singletons. Replaces the whole list. | `DEFAULT_SINGLETONS`; with `"tv"`, plus `TV_SINGLETONS` |
| `buildTarget` | `build.target` when the Vite config sets none. `false` leaves Vite's default. | `false`; with `"tv"`, `"chrome68"` (`TV_TARGET`) |
| `polyfills` | Put `LEGACY_POLYFILLS` first in `index.html`. | `false`; with `"tv"`, `true` |
| `root` | The folder of the package.json to read. | the current directory |

`sharedSingletons({ root, singletons, preset })` returns the `shared` config alone, for a config that calls `federation()` itself.

## Other frameworks {#frameworks}

A React or Vue mini app is built the same way: `react`, `react-dom` and `vue` are shared when the app depends on them, and its entry's `mount` renders into the target the host gives.

```tsx
// src/entry.tsx of a React mini app
import { createRoot } from "react-dom/client";
import { defineMiniApp } from "@js-stack/micro/remote";
import { News } from "./News";

export default defineMiniApp<{ city?: string }>({
  meta: { name: "news", version: "1.4.0" },
  mount(target, { props }) {
    const root = createRoot(target as HTMLElement);
    root.render(<News city={props.city} />);
    return () => root.unmount();
  },
});
```

## Solid JSX

Compile it with your Solid plugin and set `oxc: { jsx: "preserve" }` in the Vite config, so Vite's own JSX transform stays out (and the federation plugin then does not look for a React-style `jsx-dev-runtime` to share). The examples in the repository do this:

```js
export default defineConfig({
  oxc: { jsx: "preserve" },
  plugins: [solid(), microFederation({ name: "shell" })],
});
```
