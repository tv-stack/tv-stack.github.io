---
title: Install
description: The packages a host and a mini app need, and which peers are optional.
order: 1
---

## Host

```bash
pnpm add @tv-stack/micro
pnpm add -D vite @module-federation/vite
# Only for the Solid helper:
pnpm add solid-js
```

## Mini app

```bash
pnpm add @tv-stack/micro
pnpm add -D vite @module-federation/vite
```

## Dependencies

- `@module-federation/runtime` comes with `@tv-stack/micro`, pinned to the version the package is tested with (see [Limits](/stack/micro/limits)).
- `@module-federation/vite`, `vite` and `solid-js` are optional peers: install the ones you use. `vite` and `@module-federation/vite` are for the [build preset](/stack/micro/build-preset); `solid-js` is for [`MiniApp`](/stack/micro/host#solid-miniapp).
- The package is ESM only and `"sideEffects": false`. Import only the subpaths you use: the host never pays for `./solid`, `./remote` or `./vite` unless it imports them.

Next: [set up the host](/stack/micro/host) and [write a mini app](/stack/micro/mini-app).
