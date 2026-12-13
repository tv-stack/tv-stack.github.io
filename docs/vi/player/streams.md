---
title: Luồng video
description: Luồng MP4, HLS và DASH của chính bạn trong phần tử <video>, với hls.js, HLS gốc của trình duyệt hoặc Shaka Player, và DRM.
order: 2
---

Các nhà cung cấp luồng video phát một URL mà ứng dụng của bạn được phép phát, trong phần tử `<video>` của chính trình duyệt, với cùng API và sự kiện như nhà cung cấp YouTube và TikTok. URL là id của nguồn, và `params` trở thành thuộc tính của video (`poster`, `crossorigin`, `preload`).

```bash
pnpm add @js-stack/player
pnpm add hls.js        # cho @js-stack/player/hls (peer tuỳ chọn)
pnpm add shaka-player  # cho @js-stack/player/shaka (peer tuỳ chọn)
```

hls.js và shaka-player chỉ được nhà cung cấp của chúng import bằng `import()`: bundler đặt chúng vào chunk riêng, tải khi tạo trình phát đầu tiên của nhà cung cấp đó.

## MP4 {#mp4}

Các tệp tải dần mà trình duyệt phát được (`.mp4`, `.m4v`, `.webm`, `.mov`, `.ogv`):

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

// Tuỳ chọn của hls.js, và instance trước khi luồng được tải.
const tunedHls = createHls({ config: { maxBufferLength: 30 }, setup: (instance) => {} });
```

Khi `video.canPlayType("application/vnd.apple.mpegurl")` cho biết trình duyệt tự phát được HLS (Safari, nhiều engine TV), `hls` dùng nó và không tải gì thêm. Nếu không, nó import hls.js. `createHls({ native: false })` luôn dùng hls.js khi trình duyệt có Media Source Extensions. Trình duyệt không có cả hai thì nhận `error` với code `load`.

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

`config` được chuyển nguyên vẹn cho `player.configure` của Shaka, nên mọi tuỳ chọn của Shaka đều dùng được, kể cả DRM. `setup` nhận trình phát Shaka khi nó đã gắn vào video, trước khi luồng được tải. Shaka đọc URL `.mpd` và `.m3u8`: đặt nó trước `hls` để phát HLS bằng Shaka.

## Mỗi nhà cung cấp làm được gì {#capabilities}

| Tính năng | MP4                                      | HLS                                                                  | Shaka                                       |
| --------- | ---------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- |
| Phát      | tệp tải dần                              | HLS: gốc khi trình duyệt có, nếu không thì hls.js                   | DASH và HLS                                 |
| Tải       | không gì cả                              | `hls.js` ở trình phát đầu tiên cần nó                                | `shaka-player` ở trình phát đầu tiên        |
| DRM       | không                                    | `drmSystems` của hls.js trong `config`; gốc: của nền tảng            | Widevine, PlayReady, FairPlay: `config.drm` |
| Lỗi       | `load` (mạng, không tìm thấy), `playback` | `load` (mạng), `drm` (key system), `playback` (media, sau một lần khôi phục) | `load` (mạng), `drm`, `playback`  |
| Trực tiếp | -                                        | có (`duration` là 0)                                                 | có (`duration` là 0)                        |

Cả ba đều có play, pause, seek, mute, `setVolume`, `timeupdate`, `ended`, `start`, `loop` và `controls` (của trình duyệt). `player.video` là phần tử `<video>` khi đã sẵn sàng.

## Giới hạn {#limits}

- hls.js và Shaka Player không phải của chúng tôi: hãy kiểm tra phiên bản bạn cài có hỗ trợ TV cũ nhất của bạn. Shaka kiểm thử trên Tizen và webOS; hls.js cần Media Source Extensions.
- Chưa kiểm thử trên phần cứng TV, và luồng có DRM chưa được kiểm thử ở đây ngoài việc chuyển cấu hình.
