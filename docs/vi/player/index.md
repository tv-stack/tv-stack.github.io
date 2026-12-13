---
title: "@js-stack/player"
description: Một API phát video nhỏ trên các trình phát nhúng chính thức của YouTube và TikTok và phần tử <video> (MP4, HLS, DASH có DRM), có quảng cáo IMA, mỗi nhà cung cấp là phần tuỳ chọn, không giữ focus của remote TV.
order: 4
nav: "@js-stack/player"
source: https://github.com/tv-stack/stack
---

`@js-stack/player` phát video YouTube và TikTok trong mọi trang web qua **trình phát nhúng chính thức** của từng nền tảng: YouTube IFrame Player API và trình phát nhúng của TikTok (`tiktok.com/player/v1/<id>`) cùng API postMessage của nó. Video chạy trong iframe của chính nền tảng, theo điều khoản của họ: không tách luồng, không tải về. Luồng video của chính bạn phát trong một `<video>`: MP4, HLS và DASH có DRM ([Luồng video](streams/)), kèm quảng cáo Google IMA ([Quảng cáo](ads/)). Nó không cần framework nào và không có dependency: hls.js, Shaka Player và IMA SDK được tải từ CDN lúc chạy.

## Nó cho bạn những gì

- **Một API cho tất cả**: `createPlayer(element, { source, providers })` từ một URL hoặc `{ provider, id }`, rồi `play`, `pause`, `seek`, `mute`, `setVolume`, `destroy`, và các sự kiện `ready`, `play`, `pause`, `ended`, `timeupdate` và `error`.
- **Nhà cung cấp tuỳ chọn, plugin của trình phát**: `@js-stack/player/youtube`, `/tiktok`, `/mp4`, `/hls`, `/shaka`, và quảng cáo ở `/ima`. Ứng dụng chỉ đóng gói những nhà cung cấp nó truyền vào, và script, trang hay thư viện của một nhà cung cấp chỉ được tải khi tạo trình phát của nó.
- **Cho remote TV**: iframe nhúng nằm ngoài thứ tự tab, và khi nó lấy focus thì trình phát trả focus lại. `toggle()` và `seekBy(delta)` là phím OK và phím trái/phải.

| Import                     | Kích thước (min+gzip, kèm phần lõi) | Tải khi dùng lần đầu                  |
| -------------------------- | ----------------------------------- | ------------------------------------- |
| `@js-stack/player/youtube` | khoảng 2,5 KB                       | IFrame Player API của YouTube         |
| `@js-stack/player/tiktok`  | khoảng 2,4 KB                       | trang nhúng của TikTok                |
| `@js-stack/player/mp4`     | khoảng 2,4 KB                       | không gì cả                           |
| `@js-stack/player/hls`     | khoảng 2,9 KB                       | hls.js từ jsDelivr, trừ khi trình duyệt tự phát HLS |
| `@js-stack/player/shaka`   | khoảng 2,8 KB                       | Shaka Player từ jsDelivr              |
| `@js-stack/player/ima`     | thêm khoảng 1,7 KB                  | IMA SDK của Google                    |

## Cài đặt

```bash
pnpm add @js-stack/player
```

## YouTube

`key` của trailer trên TMDB là id video YouTube:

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
