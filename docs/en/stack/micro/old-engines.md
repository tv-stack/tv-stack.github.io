---
title: Old TV engines
description: What the build does for Chromium 68, what CI checks, and what only a device can confirm.
order: 8
---

The target is **Chromium 68** and newer: the web engines of webOS and Tizen TVs of recent years.

## What the build does

- The package ships syntax Chromium 68 runs (built with `transform.target: "chrome68"`).
- The [preset](/stack/micro/build-preset) sets `build.target: "chrome68"` and lowers the federation plugin's own scripts.
- `LEGACY_POLYFILLS`, the first script of the host's page, defines what Solid 2 and the federation runtime call and Chromium 68 lacks, each only when missing:

| Built-in | In Chromium since |
| --- | --- |
| `globalThis` | 71 |
| `queueMicrotask` | 71 |
| `Array.prototype.flat`, `flatMap` | 69 |
| `Object.fromEntries` | 73 |

A mini app runs on the host's page and needs nothing more. ES module remotes need `<script type="module">` and dynamic `import()`: Chromium 63 and newer.

## What CI tests

- `pnpm legacy` parses every built file of the package and of the example host and mini app (federation runtime and shared chunks included) as ES2020 without optional chaining and `??` (so no top-level await, class fields or logical assignment either), scans them for built-ins newer than Chromium 68 beyond the polyfilled ones, and checks that every built `index.html` starts with the polyfills.
- `pnpm example:check` runs the built example in headless Chrome (current version): load, render, mount, unmount, fallback, shared singletons loaded once, compat refusal.

## What is not tested

Running on a real Chromium 68 or on webOS or Tizen devices. The legacy check is static: a built-in it does not list, or a call it cannot see in the text, would pass it. Try a new release on the oldest device you support.
