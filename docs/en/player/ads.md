---
title: Ads
description: VAST and VMAP ads from the Google IMA SDK over the MP4, HLS and Shaka plugins, with fallback to the content, and what IMA does on a TV.
order: 3
---

The `ima(options)` plugin from `@js-stack/player/ima`, added with `player.use`, puts ads from the Google IMA SDK for HTML5 over whichever `<video>` plugin plays the source: `mp4()`, `hls()` or `shaka()`. The SDK loads from `https://imasdk.googleapis.com/js/sdkloader/ima3.js` when the first source with ads is ready. It is never bundled.

```js
import { createPlayer } from "@js-stack/player";
import { hls } from "@js-stack/player/hls";
import { ima } from "@js-stack/player/ima";

const player = createPlayer(element, { autoplay: true })
  .use(hls())
  .use(ima({ adTagUrl: "https://pubads.g.doubleclick.net/gampad/ads?..." }))
  .load("https://cdn.example.com/live/master.m3u8");
player.on("ad", (event) => {
  if (event.type === "break-start") hideControls();
  else if (event.type === "break-end") showControls();
  else if (event.type === "error") console.warn(event.error.message); // the content plays on
});
```

## Options {#options}

| Option        | Default | What it does                                                                                                         |
| ------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| `adTagUrl`    | -       | The VAST or VMAP ad tag. VAST: one pre-roll. VMAP: pre-, mid- and post-rolls at its cue points.                      |
| `adsResponse` | -       | A VAST or VMAP document as a string, in place of `adTagUrl`.                                                         |
| `timeout`     | `8000`  | Milliseconds to wait for the SDK and the ad tag once play is asked for; then the content plays without ads.          |
| `setup`       | -       | `(ima, request, renderingSettings) => void` before the request: locale, VPAID mode, UI elements, bitrate.            |

## How it plays {#flow}

- The ad tag is requested once the content is ready. `play` (or `autoplay`) starts the ads: the content waits for the pre-roll and pauses during every break.
- During a break, `play`, `pause` and `toggle` go to the ad, and `seek` does nothing.
- With VMAP, IMA follows the content's position for mid-rolls. When the content ends, `ended` comes after the post-roll.
- `ad` events: `break-start`, `start`, `skippable`, `skip`, `complete`, `break-end`, `all-done` and `error`.

## Ad errors never block the content {#errors}

The SDK not loading (offline, an ad blocker), an empty or broken ad tag, an ad that does not play, or no answer within `timeout`: each gives an `ad` event of type `error`, carrying a `PlayerError` with code `ad`, and the content plays. These are never `error` events. A source in an iframe (YouTube, TikTok) cannot carry IMA ads: it plays without them, with no `ad` event, and the SDK is not loaded.

## On a TV {#tv}

IMA's own UI is made for a mouse:

- **Skip**: IMA draws its Skip button in its own frame, which a remote's focus never reaches. Since IMA SDK 3.607, `adsManager.skip()` (what `player.skipAd()` calls) does nothing while IMA shows that button. So with IMA's default UI, a skippable ad plays to its end on a TV. The `skippable` event still tells you when it could be skipped. `skipAd()` works where IMA does not draw the button (its custom-UI mode, which Google enables per account).
- **No click-through**: a click on the ad opens the advertiser's page in a new window. A remote does not click, so on a TV nothing opens. Keep the focus on your own element so the keys stay yours.
- **Custom playback**: where IMA plays the ad in the content's own `<video>` (iOS, some TV engines), switching the source of a video that hls.js or Shaka attached can break the content. The player asks IMA to restore the content after a break. Check this on each device.
- IMA's terms and supported environments are Google's: check that your TV platform is one. IMA on TV hardware is not tested here yet.
