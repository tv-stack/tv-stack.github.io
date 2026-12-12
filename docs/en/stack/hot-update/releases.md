---
title: Releases and the CLI
description: Build, sign, verify and publish releases with the hot-update CLI, and what the release folder holds.
order: 4
---

## A release, step by step

```bash
# Once: a key pair (keep the private key out of git; give it to CI as a secret).
pnpm exec hot-update keygen --out ~/keys --key-id 2026-01

# Each release, in CI: build the mini app, then build, sign and publish it on a channel.
vite build
HOT_UPDATE_PRIVATE_KEY="$(cat ~/keys/2026-01.private.pem)" HOT_UPDATE_KEY_ID=2026-01 \
  pnpm exec hot-update build --dir dist --out release/news --version 1.5.0 --channel beta
pnpm exec hot-update verify --out release/news --channel beta --public-key ~/keys/2026-01.public.json
# Upload release/news/ to the CDN (keep the files already there).

# Later: promote to production for 10% of devices, then everyone.
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --rollout 10
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0
```

<ol class="steps">
<li><div class="box"><b><code>vite build</code></b><span>the mini app, with the <a href="/stack/hot-update/mini-app-build">release settings</a>.</span></div></li>
<li><div class="box"><b><code>hot-update build</code></b><span>hashes every file, records the links between them, writes the version and, with <code>--channel</code>, signs that channel's manifest.</span></div></li>
<li><div class="box"><b><code>hot-update verify</code></b><span>checks the channel's signature and every file against it, with the public key.</span></div></li>
<li><div class="box"><b>Upload</b><span>the release folder to the CDN, keeping the files already there.</span></div></li>
<li><div class="box"><b><code>hot-update publish</code></b><span>points a channel at a built version, with a rollout percent or the kill switch, and signs it.</span></div></li>
</ol>

## The built-in copy

The **built-in copy** is a release folder too, published on the channel `builtin` and shipped in the store package (for example in Vite's `public/builtin/news/`):

```bash
pnpm exec hot-update build --dir dist --out public/builtin/news --version 1.4.0 --channel builtin
```

The shell's `builtin` option points at it (`"./builtin/news/"`).

## The CLI

```text
hot-update keygen  --out <dir> [--key-id <id>]
hot-update build   --dir <built mini app> --out <release folder> --version <v>
                   [--channel <name>] [--rollout <0-100>] [--kill-switch] [--min-shell <v>]
                   [--app <name>] [--key-id <id>] [--key-file <file>]
hot-update publish --out <release folder> --channel <name> --version <v>
                   [--rollout <0-100>] [--kill-switch] [--key-id <id>] [--key-file <file>]
hot-update verify  --out <release folder> --channel <name> --public-key <file>
hot-update csp     --cdn <origin> [--html <built index.html>]
```

| Command | What it does |
| --- | --- |
| `keygen` | Writes a P-256 key pair: `<id>.private.pem` (mode 600) and `<id>.public.json`. See [Keys](/stack/hot-update/keys). |
| `build` | Turns a built mini app into a version of the release folder; with `--channel`, also signs that channel. `--min-shell` sets the oldest shell that may run it; `--app` defaults to the federation name in the build. |
| `publish` | Signs a channel manifest for a version already built, with `--rollout` and `--kill-switch` (see [Channels](/stack/hot-update/channels)). |
| `verify` | Checks a channel's signature and every file it lists, as a device would. |
| `csp` | Prints the Content-Security-Policy the store package needs (see [Platforms](/stack/hot-update/platforms)). |

The private key comes from `HOT_UPDATE_PRIVATE_KEY` (the PEM text, or its base64), or a file (`--key-file`, `HOT_UPDATE_PRIVATE_KEY_FILE`); the key id from `--key-id` or `HOT_UPDATE_KEY_ID`.

## The release folder

Upload it as it is; keep old `files/`, devices may still need them.

```text
<out>/files/<sha256>.<ext>      every file by content: cache forever (immutable)
<out>/versions/<version>.json   each built version, unsigned (publish signs it for a channel)
<out>/<channel>.json            the signed channel manifests: short cache (no-cache)
```

Serve it with **CORS** (`Access-Control-Allow-Origin`) for the shell's origin. `file://` pages and packaged apps send `Origin: null`; `*` is simplest, the files are public.

## From your own scripts

The same functions are in `@tv-stack/hot-update/node`: `buildRelease`, `publishChannel`, `signPayload`, `generateKeys`, `writeKeys`, `loadPrivateKey`, `findLinks`, `contentSecurityPolicy`, `main`.

```js
import { buildRelease, loadPrivateKey, publishChannel } from "@tv-stack/hot-update/node";

const privateKey = loadPrivateKey("keys/2026-01.private.pem", {});
buildRelease({ dir: "dist", out: "release/news", version: "1.5.0" });
publishChannel({
  out: "release/news",
  channel: "production",
  version: "1.5.0",
  rollout: 10,
  privateKey,
  keyId: "2026-01",
});
```

The repository's example publishes its releases this way (`examples/host/scripts/release.mjs`).
