---
title: Streams
description: Your own MP4, HLS and DASH streams in a <video> element, with hls.js, native HLS or Shaka Player, and DRM.
order: 2
---

The stream providers play a URL your app is allowed to play in the browser's own `<video>` element, with the same API and events as the YouTube and TikTok providers. The URL is the source's id, and `params` become attributes of the video (`poster`, `crossorigin`, `preload`).

```bash
pnpm add @js-stack/player
```

## Libraries from a CDN {#libraries}

hls.js and Shaka Player are not npm dependencies. Their provider adds one `<script>` tag when the first player that needs it is created (several players at once still add one tag), and uses the global it defines (`window.Hls`, `window.shaka`). A global already on the page is used as it is, with no tag. A script that fails to load (offline, blocked) gives an `error` with code `load`, and the next player tries again.

| Library      | Default URL (pinned version, jsDelivr)                                         | Override               |
| ------------ | ------------------------------------------------------------------------------ | ---------------------- |
| hls.js       | `https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js` (`HLS_JS_URL`)     | `createHls({ url })`   |
| Shaka Player | `https://cdn.jsdelivr.net/npm/shaka-player@5.3.8/dist/shaka-player.compiled.js` (`SHAKA_URL`) | `createShaka({ url })` |

A packaged TV app (Tizen `.wgt`, webOS `.ipk`) that should not depend on a CDN ships its own copy and points the provider at it:

```js
const hls = createHls({ url: "vendor/hls.min.js" });
const shaka = createShaka({ url: "vendor/shaka-player.dash.js" }); // the DASH-only build
```

`loadHlsJs(url?)` and `loadShaka(url?)` load a library ahead of time. With a Content-Security-Policy, allow `cdn.jsdelivr.net` in `script-src`, or self-host.

## MP4 {#mp4}

Progressive files the browser plays (`.mp4`, `.m4v`, `.webm`, `.mov`, `.ogv`):

```js
import { createPlayer } from "@js-stack/player";
import { mp4 } from "@js-stack/player/mp4";

const player = createPlayer(element, {
  source: "https://cdn.example.com/movie.mp4",
  providers: [mp4],
  params: { poster: "/poster.jpg" },
});
```

## HLS {#hls}

```js
import { hls, createHls } from "@js-stack/player/hls";

createPlayer(element, { source: "https://cdn.example.com/live/master.m3u8", providers: [hls] });

// hls.js options, and the instance before the stream loads.
const tunedHls = createHls({ config: { maxBufferLength: 30 }, setup: (instance) => {} });
```

When `video.canPlayType("application/vnd.apple.mpegurl")` says the browser plays HLS itself (Safari, many TV engines), `hls` uses it and loads nothing. Otherwise it loads hls.js. `createHls({ native: false })` always uses hls.js where the browser has Media Source Extensions. A browser with neither gets an `error` with code `load`.

## Shaka (DASH, HLS, DRM) {#shaka}

```js
import { createShaka } from "@js-stack/player/shaka";

const shaka = createShaka({
  config: {
    drm: {
      servers: {
        "com.widevine.alpha": "https://license.example.com/widevine",
        "com.microsoft.playready": "https://license.example.com/playready",
      },
    },
  },
  setup(player) {
    player.getNetworkingEngine().registerRequestFilter((type, request) => {
      request.headers["x-token"] = token;
    });
  },
});
createPlayer(element, { source: "https://cdn.example.com/movie.mpd", providers: [shaka] });
```

`config` goes to Shaka's `player.configure` as it is, so every Shaka option works, DRM included. `setup` gets the Shaka player once it is attached, before the stream loads. Shaka reads `.mpd` and `.m3u8` URLs: pass it before `hls` to play HLS with Shaka.

## What each one does {#capabilities}

| Feature    | MP4                                     | HLS                                                              | Shaka                                    |
| ---------- | --------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------- |
| Plays      | progressive files                       | HLS: native when the browser has it, else hls.js                 | DASH and HLS                             |
| Loads      | nothing                                 | hls.js by a `<script>` at the first player that needs it         | Shaka Player by a `<script>` at the first player |
| DRM        | no                                      | hls.js `drmSystems` in `config`; native: the platform's          | Widevine, PlayReady, FairPlay: `config.drm` |
| Errors     | `load` (network, not found), `playback` | `load` (network), `drm` (key system), `playback` (media, after one recovery) | `load` (network), `drm`, `playback` |
| Live       | -                                       | yes (`duration` is 0)                                            | yes (`duration` is 0)                    |

All three do play, pause, seek, mute, `setVolume`, `timeupdate`, `ended`, `start`, `loop` and `controls` (the browser's own). `player.video` is the `<video>` element once ready.

## Limits {#limits}

- hls.js and Shaka Player are not ours: check that the versions you load support your oldest TV. Shaka tests Tizen and webOS; hls.js needs Media Source Extensions.
- Not tested on TV hardware yet, and DRM streams are not tested here beyond passing the config through.
