---
title: "@js-stack/player"
description: A small video player API over the official YouTube and TikTok embed players and the <video> element (MP4, HLS, DASH with DRM), with IMA ads, opt-in providers and no focus trap for TV remotes.
order: 4
nav: "@js-stack/player"
source: https://github.com/tv-stack/stack
---

`@js-stack/player` plays YouTube and TikTok videos in any web page through the platforms' **official embed players**: the YouTube IFrame Player API and TikTok's embed player (`tiktok.com/player/v1/<id>`) with its postMessage API. The video plays in the platform's own iframe, under its terms: no stream extraction, no download. Your own streams play in a `<video>`: MP4, HLS and DASH with DRM ([Streams](streams/)), with Google IMA ads over them ([Ads](ads/)). It needs no framework and has no dependencies: hls.js, Shaka Player and the IMA SDK load from a CDN at run time.

## What it gives you

- **One API for all**: `createPlayer(element, { source, providers })` from a URL or `{ provider, id }`, then `play`, `pause`, `seek`, `mute`, `setVolume`, `destroy`, and the events `ready`, `play`, `pause`, `ended`, `timeupdate` and `error`.
- **Opt-in providers, the player's plugins**: `@js-stack/player/youtube`, `/tiktok`, `/mp4`, `/hls`, `/shaka`, and ads in `/ima`. An app bundles only the providers it passes in, and a provider's script, page or library loads only when a player of it is created.
- **For TV remotes**: the embed is out of the tab order, and when it takes focus the player gives it back. `toggle()` and `seekBy(delta)` are the OK and left/right keys.

| Import                     | Size (min+gzip, with the core) | Loaded on first use                     |
| -------------------------- | ------------------------------ | --------------------------------------- |
| `@js-stack/player/youtube` | about 2.5 KB                   | YouTube's IFrame Player API             |
| `@js-stack/player/tiktok`  | about 2.4 KB                   | TikTok's embed page                     |
| `@js-stack/player/mp4`     | about 2.4 KB                   | nothing                                 |
| `@js-stack/player/hls`     | about 2.9 KB                   | hls.js from jsDelivr, unless the browser plays HLS |
| `@js-stack/player/shaka`   | about 2.8 KB                   | Shaka Player from jsDelivr              |
| `@js-stack/player/ima`     | about 1.7 KB more              | Google's IMA SDK                        |

## Install

```bash
pnpm add @js-stack/player
```

## YouTube

A TMDB trailer's `key` is a YouTube video id:

```js
import { createPlayer } from "@js-stack/player";
import { youtube } from "@js-stack/player/youtube";

const player = createPlayer(document.getElementById("trailer"), {
  source: { provider: "youtube", id: trailer.key },
  providers: [youtube],
  autoplay: true,
  controls: false,
});
player.on("ended", () => closeTrailer());
player.on("error", (error) => showMessage(error.message));
```

## TikTok

```js
import { createPlayer } from "@js-stack/player";
import { tiktok } from "@js-stack/player/tiktok";

const player = createPlayer(element, {
  source: "https://www.tiktok.com/@scout2015/video/6718335390845095173",
  providers: [tiktok],
  autoplay: true,
  muted: true,
});
player.on("timeupdate", ({ currentTime, duration }) => updateProgress(currentTime / duration));
```

## Remote keys {#keys}

The player never handles keys itself; map them in the app:

```js
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") player.toggle();
  else if (event.key === "ArrowLeft") player.seekBy(-10);
  else if (event.key === "ArrowRight") player.seekBy(10);
  else if (event.keyCode === 10009 || event.keyCode === 461 || event.key === "Escape") player.destroy();
});
```

## What each provider can do {#capabilities}

| Feature                    | YouTube                             | TikTok                                    |
| -------------------------- | ----------------------------------- | ----------------------------------------- |
| play, pause, seek, mute    | yes                                 | yes                                       |
| `setVolume`                | yes                                 | no: the embed has no volume command       |
| `timeupdate`, duration     | yes, polled every 250 ms            | yes, as the embed reports it              |
| `ended`                    | yes                                 | yes                                       |
| `start`                    | yes, whole seconds                  | yes, a seek once ready                    |
| `loop`, hide controls      | yes                                 | yes                                       |
| URLs read                  | `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/` | `/@user/video/<id>`, `/player/v1/<id>`, `/embed/v2/<id>` |

`player.capabilities` says the same at run time. Errors come as a `PlayerError` with a `code`: `source`, `load`, `not-found`, `not-embeddable`, `timeout`, `autoplay`, `playback`, `drm`, `ad` (only in `ad` events) or `unknown`. The stream providers are on the [Streams](streams/) page.

If the provider's player is not ready within `readyTimeout` milliseconds (15000 by default; `0` turns it off), the player emits an `error` with code `timeout`. A late `ready` still works.

## Old TV engines and limits {#limits}

- Supported TV engines start at Chromium 68 (webOS 5+, Tizen 5.5+). There is no ES5 build: Chromium 38-era engines are not supported. Not tested on TV hardware yet.
- What runs inside the iframe is YouTube's or TikTok's code, and may drop support for an old engine at any time: test on the oldest TV you support.
- YouTube refuses pages that send no referrer (errors 152 and 153): a TV app packaged as local files may get `not-embeddable`; check on the device.
- TikTok: no volume control (only mute), and no error from the embed when its page never loads: `readyTimeout` covers that.

The full reference (options, every member, errors) is the package's [README](https://github.com/tv-stack/stack/blob/main/packages/player/README.md).
