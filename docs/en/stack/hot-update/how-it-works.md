---
title: How it fits together
description: The store package, the CDN and IndexedDB, and what happens at each launch and in the background.
order: 1
---

Three places hold a mini app's versions:

- the **store package**, installed by the TV's store: the shell's code and the **built-in copy** of each mini app, with its signed manifest,
- the **CDN**, any static host with CORS on: signed channel manifests and every file of every version, by content hash,
- **IndexedDB** on the TV: the versions downloaded so far, their files stored by SHA-256.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Store package</div><div class="box"><b>index.html, shell code</b><span>host + hot-update; the public keys</span></div><div class="box"><b>builtin/news/</b><span><code>builtin.json</code> + <code>files/</code>: the built-in copy (1.0.0)</span></div><div class="box"><b>Config</b><span>the CSP allows <code>blob:</code> and the CDN</span></div></div>
<div class="arrow left">fetch</div>
<div class="lane"><div class="lane-title">Static CDN (CORS on)</div><div class="box"><b>news/production.json, news/beta.json</b><span>signed channel manifests, short cache</span></div><div class="box"><b>news/files/&lt;sha256&gt;.js|.css|.png</b><span>every file by content, cached forever</span></div><div class="box"><b>news/versions/&lt;version&gt;.json</b><span>each built version, unsigned</span></div></div>
</div><div class="caption">The CDN folder is written by <code>hot-update build</code> and <code>publish</code>, in CI, with the private key.</div></div>

## At launch

<ol class="steps">
<li><div class="box"><b>Choose the version</b><span>a pending version becomes active; a failed one is rolled back; else the built-in copy (see <a href="/stack/hot-update/launch">Choosing the version at launch</a>).</span></div></li>
<li><div class="box"><b>Check it again</b><span>load the chosen version's files, check every SHA-256 and the manifest's signature.</span></div></li>
<li><div class="box"><b>Run it from verified bytes</b><span>make <code>blob:</code> modules from the files; the federation runtime imports the entry (see <a href="/stack/hot-update/verification">How every chunk is verified</a>).</span></div></li>
</ol>

## Later, in the background

<ol class="steps">
<li><div class="box"><b>Check the channel</b><span>fetch <code>&lt;channel&gt;.json</code>, verify the signature, check rollout, kill switch and compat.</span></div></li>
<li><div class="box"><b>Download</b><span>fetch the files that are not stored yet, verify each, store them; the status becomes <code>ready</code> for the next launch.</span></div></li>
<li><div class="box"><b>Mark ready</b><span>the running mini app calls <code>markReady()</code>: it becomes the last good version, and versions nothing points at are deleted.</span></div></li>
</ol>

## Where the work happens

| Step | Function |
| --- | --- |
| Launch choice | `decideLaunch` (pure, exported) |
| Store update check | `needsStoreUpdate` (`minShell` and micro's `checkShared`) |
| Manifest check | signature, shape, app, channel, `seq` |
| Loading | the plugin's `beforeLoadApp`, `fetch` and `loadEntry` hooks |
| Storage | `indexedDbStore()` (database `tv-stack-hot-update`) |
| Release tooling | `hot-update` CLI and `@tv-stack/hot-update/node` |
