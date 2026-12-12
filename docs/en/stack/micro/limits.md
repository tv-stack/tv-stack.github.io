---
title: Limits
description: What @tv-stack/micro does not do, and the versions it is tested with.
order: 9
---

- **Code is never unloaded.** `update` loads the new version's modules next to the old ones; the old ones stay in memory until the page reloads. Switching versions often in one session grows memory.
- **Singletons cannot be upgraded at runtime.** The host's copy of `solid-js` (and every shared singleton) is the one all mini apps use. A mini app that needs a newer one waits for a host (store) update; the [compat check](/stack/micro/compat) makes that explicit.
- **One host per page.** The federation instance is global to the page.
- **CORS.** The host fetches each mini app's manifest and modules across origins.
- **No manifest, no compat check.** A `remoteEntry.js` URL skips it.
- **Hooks do not see every chunk** of an ES module remote (see [Plugin hooks](/stack/micro/plugin-hooks#what-hooks-cannot-see)); `@tv-stack/hot-update` works around it.

## Versions

Tested with `@module-federation/runtime` 2.9.7 and `@module-federation/vite` 1.26.0 (pinned in package.json). The preset works around one issue of that plugin version: it shares a built-in list of Solid 1 subpaths of `solid-js` in dev (`solid-js/web`, `/store`, `/jsx-dev-runtime`, ...), which Solid 2 does not have; the preset sets an explicit `shareKey` on each singleton, which turns that list off.
