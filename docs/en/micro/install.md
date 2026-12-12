---
title: Install
description: The packages a host and a mini app need, and which peers are optional.
order: 1
---

## Host

```bash
pnpm add @js-stack/micro
pnpm add -D vite @module-federation/vite
# Only for the Solid helper:
pnpm add solid-js
```

## Mini app

```bash
pnpm add @js-stack/micro
pnpm add -D vite @module-federation/vite
```

## Dependencies

- `@module-federation/runtime` comes with `@js-stack/micro`, pinned to the version the package is tested with (see [Limits](/micro/limits)).
- `@module-federation/vite`, `vite` and `solid-js` are optional peers: install the ones you use. `vite` and `@module-federation/vite` are for the [build preset](/micro/build-preset); `solid-js` is for [`MiniApp`](/micro/host#solid-miniapp).
- The package is ESM only and `"sideEffects": false`. Import only the subpaths you use: the host never pays for `./solid`, `./remote` or `./vite` unless it imports them.

Next: [set up the host](/micro/host) and [write a mini app](/micro/mini-app).
