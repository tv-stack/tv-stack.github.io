---
title: Streams
description: Your own MP4, HLS and DASH streams in a <video> element, with hls.js, native HLS or Shaka Player, and DRM.
order: 2
---

The stream providers play a URL your app is allowed to play in the browser's own `<video>` element, with the same API and events as the YouTube and TikTok providers. The URL is the source's id, and `params` become attributes of the video (`poster`, `crossorigin`, `preload`).

```bash
pnpm add @js-stack/player
pnpm add hls.js        # for @js-stack/player/hls (optional peer)
pnpm add shaka-player  # for @js-stack/player/shaka (optional peer)
```

hls.js and shaka-player are imported with `import()` by their provider only: your bundler puts them in their own chunk, fetched when the first player of that provider is created.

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

When `video.canPlayType("application/vnd.apple.mpegurl")` says the browser plays HLS itself (Safari, many TV engines), `hls` uses it and loads nothing. Otherwise it imports hls.js. `createHls({ native: false })` always uses hls.js where the browser has Media Source Extensions. A browser with neither gets an `error` with code `load`.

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
| Loads      | nothing                                 | `hls.js` at the first player that needs it                       | `shaka-player` at the first player       |
| DRM        | no                                      | hls.js `drmSystems` in `config`; native: the platform's          | Widevine, PlayReady, FairPlay: `config.drm` |
| Errors     | `load` (network, not found), `playback` | `load` (network), `drm` (key system), `playback` (media, after one recovery) | `load` (network), `drm`, `playback` |
| Live       | -                                       | yes (`duration` is 0)                                            | yes (`duration` is 0)                    |

All three do play, pause, seek, mute, `setVolume`, `timeupdate`, `ended`, `start`, `loop` and `controls` (the browser's own). `player.video` is the `<video>` element once ready.

## Limits {#limits}

- hls.js and Shaka Player are not ours: check that the versions you install support your oldest TV. Shaka tests Tizen and webOS; hls.js needs Media Source Extensions.
- Not tested on TV hardware yet, and DRM streams are not tested here beyond passing the config through.
