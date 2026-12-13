---
title: Luồng video
description: Luồng MP4, HLS và DASH của chính bạn trong phần tử <video>, với hls.js, HLS gốc của trình duyệt hoặc Shaka Player, và DRM.
order: 2
---

Các nhà cung cấp luồng video phát một URL mà ứng dụng của bạn được phép phát, trong phần tử `<video>` của chính trình duyệt, với cùng API và sự kiện như nhà cung cấp YouTube và TikTok. URL là id của nguồn, và `params` trở thành thuộc tính của video (`poster`, `crossorigin`, `preload`).

```bash
pnpm add @js-stack/player
```

## Thư viện từ CDN {#libraries}

hls.js và Shaka Player không phải dependency npm. Nhà cung cấp của chúng thêm một thẻ `<script>` khi tạo trình phát đầu tiên cần đến (nhiều trình phát cùng lúc vẫn chỉ thêm một thẻ), và dùng biến toàn cục mà thư viện định nghĩa (`window.Hls`, `window.shaka`). Nếu biến toàn cục đã có sẵn trên trang thì nó được dùng luôn, không thêm thẻ. Script không tải được (mất mạng, bị chặn) cho một `error` với code `load`, và trình phát tiếp theo sẽ thử lại.

| Thư viện     | URL mặc định (phiên bản cố định, jsDelivr)                                     | Đổi URL                |
| ------------ | ------------------------------------------------------------------------------ | ---------------------- |
| hls.js       | `https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js` (`HLS_JS_URL`)     | `createHls({ url })`   |
| Shaka Player | `https://cdn.jsdelivr.net/npm/shaka-player@5.3.8/dist/shaka-player.compiled.js` (`SHAKA_URL`) | `createShaka({ url })` |

Ứng dụng TV đóng gói (Tizen `.wgt`, webOS `.ipk`) không muốn phụ thuộc CDN thì kèm bản sao của riêng nó và trỏ nhà cung cấp tới đó:

```js
const hls = createHls({ url: "vendor/hls.min.js" });
const shaka = createShaka({ url: "vendor/shaka-player.dash.js" }); // bản chỉ có DASH
```

`loadHlsJs(url?)` và `loadShaka(url?)` tải trước một thư viện. Nếu có Content-Security-Policy, hãy cho phép `cdn.jsdelivr.net` trong `script-src`, hoặc tự host.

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

Khi `video.canPlayType("application/vnd.apple.mpegurl")` cho biết trình duyệt tự phát được HLS (Safari, nhiều engine TV), `hls` dùng nó và không tải gì thêm. Nếu không, nó tải hls.js. `createHls({ native: false })` luôn dùng hls.js khi trình duyệt có Media Source Extensions. Trình duyệt không có cả hai thì nhận `error` với code `load`.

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
| Tải       | không gì cả                              | hls.js bằng một `<script>` ở trình phát đầu tiên cần nó              | Shaka Player bằng một `<script>` ở trình phát đầu tiên |
| DRM       | không                                    | `drmSystems` của hls.js trong `config`; gốc: của nền tảng            | Widevine, PlayReady, FairPlay: `config.drm` |
| Lỗi       | `load` (mạng, không tìm thấy), `playback` | `load` (mạng), `drm` (key system), `playback` (media, sau một lần khôi phục) | `load` (mạng), `drm`, `playback`  |
| Trực tiếp | -                                        | có (`duration` là 0)                                                 | có (`duration` là 0)                        |

Cả ba đều có play, pause, seek, mute, `setVolume`, `timeupdate`, `ended`, `start`, `loop` và `controls` (của trình duyệt). `player.video` là phần tử `<video>` khi đã sẵn sàng.

## Giới hạn {#limits}

- hls.js và Shaka Player không phải của chúng tôi: hãy kiểm tra phiên bản bạn tải có hỗ trợ TV cũ nhất của bạn. Shaka kiểm thử trên Tizen và webOS; hls.js cần Media Source Extensions.
- Chưa kiểm thử trên phần cứng TV, và luồng có DRM chưa được kiểm thử ở đây ngoài việc chuyển cấu hình.
