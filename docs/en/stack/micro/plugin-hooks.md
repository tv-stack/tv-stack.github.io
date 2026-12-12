---
title: Plugin hooks
description: A MicroPlugin is a federation runtime plugin with three host hooks around a whole mini app load.
order: 5
---

A `MicroPlugin` is a federation runtime plugin with three more hooks. Pass plugins in `plugins` or with `host.use(plugin)`:

```ts
const logger: MicroPlugin = {
  name: "logger",
  // Host hooks: around a whole mini app load.
  beforeLoadApp(args) {
    console.log("loading", args.name, "from", args.manifest);
  },
  afterLoadApp({ name, entry }) {
    console.log("loaded", name, entry.meta?.version);
  },
  loadAppError({ name, error }) {
    console.warn(name, error.code);
  },
  // Any federation runtime hook, registered on the instance as it is.
  fetch(url) {
    console.log("fetch", url);
  },
};
```

## Host hooks

| Hook | Runs | May return |
| --- | --- | --- |
| `beforeLoadApp` | before each load of a mini app (`{ name, manifest, expose }`) | the args with another `manifest`: that version is loaded (the remote is re-registered). |
| `afterLoadApp` | after a load, with the `entry` | nothing |
| `loadAppError` | after a failed or refused load, with the `MicroError`, before the fallbacks | an entry to use instead (a kept older build). The first plugin that returns one wins. |

The host-level hooks have names the federation runtime does not use, so one object can carry both kinds.

## Federation runtime hooks

Every hook of `@module-federation/runtime` works, passed through as it is; see its plugin docs for the full list and their arguments. The most useful here:

| Hook | Runs | Use |
| --- | --- | --- |
| `beforeRequest` | before a remote module id is resolved | rewrite the id or the remote |
| `fetch` | for the manifest (any fetch the runtime makes) | return a `Response` from a local cache; verify the manifest before it is used |
| `loadRemoteSnapshot` | after the manifest is parsed | read or change the manifest (the compat check runs here) |
| `loadEntry` | before the remote entry is loaded | return the container yourself (from a cache, a verified blob) |
| `createScript` | for a classic-script remote entry only | add attributes (`integrity`, `crossorigin`), replace the element |
| `errorLoadRemote` | when a remote fails inside the runtime | return a module to recover (an older version) |
| `afterLoadEntry`, `afterLoadRemote` | after the entry, after the module | record success, timing |

## The order of one load

<ol class="steps">
<li><div class="box"><b><code>beforeLoadApp</code></b><span>may swap the manifest; the remote is (re-)registered</span></div></li>
<li><div class="box"><b><code>beforeRequest</code></b><span>the remote module id is resolved</span></div></li>
<li><div class="box"><b><code>fetch</code></b><span>the manifest</span></div></li>
<li><div class="box"><b><code>loadRemoteSnapshot</code></b><span>the compat check</span></div></li>
<li><div class="box"><b><code>loadEntry</code></b><span>then the entry's <code>import()</code></span></div></li>
<li><div class="box"><b><code>onLoad</code>, <code>afterLoadApp</code></b><span>the entry is ready</span></div></li>
</ol>

On a failure: `errorLoadRemote` (inside the runtime) → `loadAppError` → the mini app's `fallback` → the host's `fallback`.

The runtime rethrows a hook's error with a prefixed message; the host gives the typed `MicroError` back (so `INCOMPATIBLE` from the compat check stays `INCOMPATIBLE`).

## What hooks cannot see {#what-hooks-cannot-see}

With the Vite build, remote entries are ES modules. The runtime loads them with `import()`, so `createScript` never runs for them, and the mini app's other chunks are imported by the browser's module loader directly, without any federation hook. A plugin sees and can replace the manifest (`fetch`) and the entry (`loadEntry`), not each chunk.

[`@tv-stack/hot-update`](/stack/hot-update/) is built on these hooks: `beforeLoadApp` picks the stored or built-in version, `fetch` serves the mini app's manifest from verified local bytes, `loadEntry` imports the remote entry from them, and `createScript` and `createLink` refuse a file of the release asked for by URL. It verifies every chunk anyway by loading all of them from verified `blob:` URLs: see [How every chunk is verified](/stack/hot-update/verification).
