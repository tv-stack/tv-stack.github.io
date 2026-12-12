---
title: Mini app build
description: The three Vite settings that let every file of a mini app load from verified bytes, and what the CLI refuses.
order: 3
---

Build the mini app with the [micro preset](/micro/build-preset) as usual, with three settings that let every file be loaded from verified bytes:

```js
// vite.config.js of the mini app, for releases
export default defineConfig({
  base: "./", // relative URLs: resolved against each module, which hot-update rewrites
  build: {
    modulePreload: false, // no <link rel="modulepreload"> to URLs outside the verified modules
    cssCodeSplit: false, // one CSS file, loaded by the remote entry through new URL(…, import.meta.url)
  },
  plugins: [
    microFederation({
      name: "news",
      preset: "tv",
      exposes: { "./entry": "./src/entry.tsx" },
    }),
  ],
});
```

| Setting | Why |
| --- | --- |
| `base: "./"` | Every URL the build writes is relative to the module that uses it, so the CLI can record it as a link and hot-update can point it at a verified `blob:` URL. |
| `build.modulePreload: false` | Vite's preload helper would add `<link rel="modulepreload">` to network URLs. |
| `build.cssCodeSplit: false` | One CSS file, reached from the entry by `new URL(…, import.meta.url)`, which is a link the CLI records. |

## What the release must be

`preset: "tv"` is not one of the three: it is the micro preset's output for TVs (Chromium 68, the polyfills), the same in the shell's config. See [Running on TVs and old engines](/micro/old-engines).

The remote entry must be an ES module (the preset's default). The CLI refuses a build it cannot verify and says why:

- **A static import cycle between chunks.** A module's `blob:` URL is made after the URLs of what it imports, so a cycle has no order. Rolldown rarely makes one; if the CLI reports one, change the chunking (`build.rollupOptions.output.manualChunks` or `advancedChunks`). Dynamic imports may form cycles.
- **An import of a URL outside the release**, static or a constant dynamic import.
- **A bare specifier** (`import "solid-js"` left in the output).

With an absolute `base` the CLI warns: imports under it are rewritten, but preload URLs Vite computes at run time would point at the network.

An `import()` with a computed specifier is left as it is (the federation runtime has some, for other remotes); it cannot reach a file of the release unverified (see [Fail closed](/hot-update/verification#fail-closed)). The CLI lists them as warnings.

## Two builds of one mini app

A mini app loaded only with `@js-stack/micro` is built with an absolute `base`; for hot updates the same code is built with `base: "./"` and the settings above. The repository's example does this in `examples/host/scripts/release.mjs`: it builds hello with Vite's `build()` and those overrides, once per version.
