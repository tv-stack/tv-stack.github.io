---
title: "@js-stack/player"
description: Một API phát video nhỏ trên các trình phát nhúng chính thức của YouTube và TikTok và phần tử <video> (MP4, HLS, DASH có DRM), có quảng cáo IMA, mỗi plugin là phần tuỳ chọn, không giữ focus của remote TV.
order: 4
nav: "@js-stack/player"
source: https://github.com/tv-stack/stack
---

`@js-stack/player` phát video YouTube và TikTok trong mọi trang web qua **trình phát nhúng chính thức** của từng nền tảng: YouTube IFrame Player API và trình phát nhúng của TikTok (`tiktok.com/player/v1/<id>`) cùng API postMessage của nó. Video chạy trong iframe của chính nền tảng, theo điều khoản của họ: không tách luồng, không tải về. Luồng video của chính bạn phát trong một `<video>`: MP4, HLS và DASH có DRM ([Luồng video](streams/)), kèm quảng cáo Google IMA ([Quảng cáo](ads/)). Nó không cần framework nào và không có dependency: hls.js, Shaka Player và IMA SDK được tải từ CDN lúc chạy.

## Nó cho bạn những gì

- **Một API cho tất cả**: `createPlayer(element, options)`, thêm các plugin nó có thể dùng bằng `.use(plugin)`, và phát một URL hoặc `{ provider, id }` bằng `.load(source)`; rồi `play`, `pause`, `seek`, `mute`, `setVolume`, `destroy`, và các sự kiện `ready`, `play`, `pause`, `ended`, `timeupdate` và `error`.
- **Plugin tuỳ chọn**: `youtube()` từ `@js-stack/player/youtube`, `tiktok()`, `mp4()`, `hls()`, `shaka()` từ `/tiktok`, `/mp4`, `/hls`, `/shaka`, và quảng cáo, `ima()`, từ `/ima`. Ứng dụng chỉ đóng gói những plugin nó import, và script, trang hay thư viện của một plugin chỉ được tải khi một nguồn của nó được tải.
- **Cho remote TV**: iframe nhúng nằm ngoài thứ tự tab, và khi nó lấy focus thì trình phát trả focus lại. `toggle()` và `seekBy(delta)` là phím OK và phím trái/phải.

| Import                     | Kích thước (min+gzip, kèm phần lõi) | Tải khi dùng lần đầu                  |
| -------------------------- | ----------------------------------- | ------------------------------------- |
| `@js-stack/player/youtube` | khoảng 2,8 KB                       | IFrame Player API của YouTube         |
| `@js-stack/player/tiktok`  | khoảng 2,7 KB                       | trang nhúng của TikTok                |
| `@js-stack/player/mp4`     | khoảng 2,6 KB                       | không gì cả                           |
| `@js-stack/player/hls`     | khoảng 3,1 KB                       | hls.js từ jsDelivr, trừ nơi không có Media Source (Safari trên iOS) |
| `@js-stack/player/shaka`   | khoảng 3,0 KB                       | Shaka Player từ jsDelivr              |
| `@js-stack/player/ima`     | thêm khoảng 1,7 KB                  | IMA SDK của Google                    |

## Cài đặt

```bash
pnpm add @js-stack/player
```

## Plugin và nguồn {#plugins}

Tạo một trình phát, thêm các plugin nó có thể dùng, rồi tải một nguồn. `use` và `load` trả về chính trình phát, nên có thể nối chuỗi:

```js
import { createPlayer } from "@js-stack/player";
import { hls } from "@js-stack/player/hls";
import { ima } from "@js-stack/player/ima";

const player = createPlayer(element, { autoplay: true })
  .use(hls())
  .use(ima({ adTagUrl }))
  .load("https://cdn.example.com/live/master.m3u8");
```

- Mỗi plugin là một lời gọi hàm tạo: `youtube()`, `tiktok()`, `mp4()`, `hls(options?)`, `shaka(options?)` và `ima(options)`. Plugin trùng tên với một plugin đang dùng sẽ thay thế nó.
- Plugin video được thêm trước tiên mà đọc được URL sẽ phát nó. Plugin quảng cáo áp dụng cho plugin video nào đang phát nguồn; trên YouTube hoặc TikTok nó không làm gì và không tải gì.
- `load` ném một `PlayerError` với code `source` khi không plugin nào đang dùng đọc được nguồn. Gọi `load` lần nữa sẽ phát video tiếp theo trong cùng phần tử: video hiện tại bị huỷ, các listener vẫn giữ.
- Các lệnh gọi trước lần `load` đầu tiên sẽ chờ nó.

Phiên bản đầu nhận `createPlayer(element, { source, providers: [youtube] })`; nay là `createPlayer(element).use(youtube()).load(source)`.

## YouTube

`key` của trailer trên TMDB là id video YouTube:

```js
import { createPlayer } from "@js-stack/player";
import { youtube } from "@js-stack/player/youtube";

const player = createPlayer(document.getElementById("trailer"), { autoplay: true, controls: false })
  .use(youtube())
  .load({ provider: "youtube", id: trailer.key });
player.on("ended", () => closeTrailer());
player.on("error", (error) => showMessage(error.message));
```

## TikTok

```js
import { createPlayer } from "@js-stack/player";
import { tiktok } from "@js-stack/player/tiktok";

const player = createPlayer(element, { autoplay: true, muted: true })
  .use(tiktok())
  .load("https://www.tiktok.com/@scout2015/video/6718335390845095173");
player.on("timeupdate", ({ currentTime, duration }) => updateProgress(currentTime / duration));
```

## Phím remote {#keys}

Trình phát không tự xử lý phím; ứng dụng tự gán:

```js
document.addEventListener("keydown", (event) => {
  if (event.key === "Enter") player.toggle();
  else if (event.key === "ArrowLeft") player.seekBy(-10);
  else if (event.key === "ArrowRight") player.seekBy(10);
  else if (event.keyCode === 10009 || event.keyCode === 461 || event.key === "Escape") player.destroy();
});
```

## Mỗi nhà cung cấp làm được gì {#capabilities}

| Tính năng                  | YouTube                             | TikTok                                    |
| -------------------------- | ----------------------------------- | ----------------------------------------- |
| play, pause, seek, mute    | có                                  | có                                        |
| `setVolume`                | có                                  | không: trình phát nhúng không có lệnh âm lượng |
| `timeupdate`, thời lượng   | có, đọc mỗi 250 ms                  | có, theo trình phát nhúng báo             |
| `ended`                    | có                                  | có                                        |
| `start`                    | có, theo giây chẵn                  | có, bằng một lần seek khi sẵn sàng        |
| `loop`, ẩn thanh điều khiển | có                                 | có                                        |
| URL đọc được               | `watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, `/live/` | `/@user/video/<id>`, `/player/v1/<id>`, `/embed/v2/<id>` |

`player.capabilities` cho biết điều này lúc chạy. Lỗi đến dưới dạng `PlayerError` có `code`: `source`, `load`, `not-found`, `not-embeddable`, `timeout`, `autoplay`, `playback`, `drm`, `ad` (chỉ trong sự kiện `ad`) hoặc `unknown`. Các nhà cung cấp luồng video ở trang [Luồng video](streams/).

Nếu trình phát của nhà cung cấp chưa sẵn sàng sau `readyTimeout` mili giây (mặc định 15000; `0` để tắt), trình phát phát sự kiện `error` với code `timeout`. Nếu `ready` đến muộn thì vẫn chạy bình thường.

## Engine TV cũ và giới hạn {#limits}

- Engine TV được hỗ trợ bắt đầu từ Chromium 68 (webOS 5+, Tizen 5.5+). Không có bản build ES5: engine thời Chromium 38 không được hỗ trợ. Chưa thử trên TV thật.
- Thứ chạy trong iframe là mã của YouTube hoặc TikTok, và có thể ngừng hỗ trợ engine cũ bất cứ lúc nào: hãy thử trên TV cũ nhất bạn hỗ trợ.
- YouTube từ chối trang không gửi referrer (lỗi 152 và 153): ứng dụng TV đóng gói dạng file cục bộ có thể gặp `not-embeddable`; hãy thử trên thiết bị.
- TikTok: không chỉnh được âm lượng (chỉ tắt tiếng), và trình phát nhúng không báo lỗi khi trang của nó không tải được: `readyTimeout` lo việc đó.

Tài liệu đầy đủ (tuỳ chọn, mọi thành phần, lỗi) là [README](https://github.com/tv-stack/stack/blob/main/packages/player/README.md) của gói.
