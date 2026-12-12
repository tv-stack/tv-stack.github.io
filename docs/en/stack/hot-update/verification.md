---
title: How every chunk is verified
description: Why federation hooks alone cannot verify a mini app, and how hot-update runs every file of a release from verified blob: URLs.
order: 8
---

A Vite build of a mini app is many ES modules: the remote entry imports chunks, which import more chunks, statically and with `import()`. The federation runtime has hooks for the manifest (`fetch`) and the remote entry (`loadEntry`), and `createScript` and `createLink` for classic scripts and links. But the browser imports the remote entry's chunks itself: **no federation hook sees them**. A plugin that only checked the entry would let every other chunk load unverified from the network.

Import maps or a service worker could redirect them, but import maps need Chromium 89, and service workers are not an option on these TVs (see [Storage](/stack/hot-update/storage)).

So hot-update does not let the browser fetch any file of the release.

<ol class="steps">
<li><div class="box"><b>At build time: record the links</b><span>The CLI parses every JavaScript file (with acorn, not a text scan) and every CSS file, and records where each one points at another file of the release: static imports, <code>import("…")</code> with a constant specifier, <code>new URL("…", import.meta.url)</code>, other uses of <code>import.meta</code>, CSS <code>url()</code>. These links (kind, offsets, target) are part of the signed manifest. It refuses a release it cannot load this way.</span></div></li>
<li><div class="box"><b>At launch: rewrite, leaves first</b><span>hot-update has the bytes of every file, each checked against its SHA-256. It makes a <code>blob:</code> URL for each file, leaves first, replacing each link in the text before the URL is made: a static import gets the target's <code>blob:</code> URL, a dynamic import or <code>new URL(…, import.meta.url)</code> gets a call that looks the target's <code>blob:</code> URL up when it runs, a CSS <code>url()</code> gets the image's or font's <code>blob:</code> URL.</span></div></li>
<li><div class="box"><b>The federation runtime</b><span>gets the mini app's <code>mf-manifest.json</code> from the plugin's <code>fetch</code> hook (from the verified bytes, with its <code>publicPath</code> set to a virtual URL on the <code>.invalid</code> domain), and the remote entry from the plugin's <code>loadEntry</code> hook: <code>import()</code> of its <code>blob:</code> URL. Every module it reaches is another verified <code>blob:</code>.</span></div></li>
<li><div class="box"><b>Fail closed</b><span>A URL the CLI could not rewrite resolves against the virtual <code>.invalid</code> base (or against a <code>blob:</code> URL, which cannot be a base): it fails to load instead of fetching an unverified copy. <code>createScript</code> and <code>createLink</code> refuse a URL of the release (<code>UNVERIFIED_LOAD</code>).</span></div></li>
</ol>

## What each hook covers

| What is loaded | Through | Verified by |
| --- | --- | --- |
| the mini app's `mf-manifest.json` | federation `fetch` hook | served from the verified bytes |
| `remoteEntry.js` | federation `loadEntry` hook | `import()` of its verified `blob:` |
| chunks imported by other chunks | no hook: the browser's module loader | rewritten to verified `blob:` URLs (links) |
| CSS of an expose, assets by `new URL(…)` | no hook | rewritten (links) |
| a classic-script entry, preloads by URL | `createScript`, `createLink` | refused (`UNVERIFIED_LOAD`): ES module releases only |

## Fail closed {#fail-closed}

The virtual base looks like `http://<app>-<version>-<n>.hot-update.invalid/`. The `.invalid` top-level domain never resolves, so a URL the CLI did not record (a computed `import()`, a path built at run time) cannot reach the network: it fails, and the error shows. Nothing of the release is ever fetched by URL after the bytes were checked.

## What a release must be

The CLI checks all of it (see [Mini app build](/stack/hot-update/mini-app-build)):

- an ES module remote entry (`remoteEntry.type: "module"`, the preset's default),
- no static import cycle between chunks (dynamic imports may form cycles),
- no static or constant dynamic import of a URL outside the release, and no bare specifier,
- `base: "./"`, `build.modulePreload: false`, `build.cssCodeSplit: false`.

An `import()` with a computed specifier is left as it is; it cannot reach a file of the release unverified, for the reason above. The CLI lists them as warnings.
