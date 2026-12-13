---
title: Quảng cáo
description: Quảng cáo VAST và VMAP từ Google IMA SDK trên các plugin MP4, HLS và Shaka, quay về nội dung khi lỗi, và IMA làm gì trên TV.
order: 3
---

Plugin `ima(options)` từ `@js-stack/player/ima`, thêm bằng `player.use`, đặt quảng cáo từ Google IMA SDK cho HTML5 lên plugin `<video>` nào đang phát nguồn: `mp4()`, `hls()` hoặc `shaka()`. SDK được tải từ `https://imasdk.googleapis.com/js/sdkloader/ima3.js` khi nguồn có quảng cáo đầu tiên sẵn sàng. Nó không bao giờ được đóng gói vào ứng dụng.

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
  else if (event.type === "error") console.warn(event.error.message); // nội dung vẫn phát
});
```

## Tuỳ chọn {#options}

| Tuỳ chọn      | Mặc định | Tác dụng                                                                                                             |
| ------------- | -------- | -------------------------------------------------------------------------------------------------------------------- |
| `adTagUrl`    | -        | Ad tag VAST hoặc VMAP. VAST: một pre-roll. VMAP: pre-, mid- và post-roll tại các cue point của nó.                   |
| `adsResponse` | -        | Một tài liệu VAST hoặc VMAP dạng chuỗi, thay cho `adTagUrl`.                                                         |
| `timeout`     | `8000`   | Số mili giây chờ SDK và ad tag sau khi được yêu cầu phát; hết thời gian thì nội dung phát không có quảng cáo.        |
| `setup`       | -        | `(ima, request, renderingSettings) => void` trước khi yêu cầu quảng cáo: ngôn ngữ, chế độ VPAID, phần tử UI, bitrate. |

## Cách nó phát {#flow}

- Ad tag được yêu cầu khi nội dung đã sẵn sàng. `play` (hoặc `autoplay`) bắt đầu quảng cáo: nội dung chờ pre-roll và tạm dừng trong mỗi lượt quảng cáo.
- Trong lượt quảng cáo, `play`, `pause` và `toggle` điều khiển quảng cáo, còn `seek` không làm gì.
- Với VMAP, IMA theo dõi vị trí của nội dung để phát mid-roll. Khi nội dung kết thúc, `ended` đến sau post-roll.
- Sự kiện `ad`: `break-start`, `start`, `skippable`, `skip`, `complete`, `break-end`, `all-done` và `error`.

## Lỗi quảng cáo không bao giờ chặn nội dung {#errors}

SDK không tải được (mất mạng, trình chặn quảng cáo), ad tag rỗng hoặc hỏng, quảng cáo không phát được, hoặc không có phản hồi trong `timeout`: mỗi trường hợp cho một sự kiện `ad` kiểu `error`, mang một `PlayerError` có code `ad`, và nội dung vẫn phát. Đây không bao giờ là sự kiện `error`. Nguồn chạy trong iframe (YouTube, TikTok) không thể có quảng cáo IMA: nó phát không có quảng cáo, không có sự kiện `ad`, và SDK không được tải.

## Trên TV {#tv}

Giao diện riêng của IMA được làm cho chuột:

- **Bỏ qua**: IMA vẽ nút Skip trong khung riêng của nó, nơi focus của remote không bao giờ tới được. Từ IMA SDK 3.607, `adsManager.skip()` (thứ mà `player.skipAd()` gọi) không làm gì khi IMA đang hiện nút đó. Vì vậy với giao diện mặc định của IMA, quảng cáo có thể bỏ qua sẽ phát đến hết trên TV. Sự kiện `skippable` vẫn cho bạn biết lúc có thể bỏ qua. `skipAd()` chỉ hoạt động khi IMA không vẽ nút đó (chế độ UI tuỳ chỉnh của IMA, do Google bật theo từng tài khoản).
- **Không có click-through**: nhấp vào quảng cáo sẽ mở trang của nhà quảng cáo trong cửa sổ mới. Remote không nhấp, nên trên TV không có gì mở ra. Hãy giữ focus trên phần tử của chính bạn để các phím vẫn thuộc về ứng dụng.
- **Custom playback**: ở nơi IMA phát quảng cáo trong chính `<video>` của nội dung (iOS, một số engine TV), việc đổi nguồn của video mà hls.js hoặc Shaka đã gắn vào có thể làm hỏng nội dung. Trình phát yêu cầu IMA khôi phục nội dung sau mỗi lượt quảng cáo. Hãy kiểm tra điều này trên từng thiết bị.
- Điều khoản và các môi trường được hỗ trợ của IMA là của Google: hãy kiểm tra nền tảng TV của bạn có trong đó. IMA trên phần cứng TV chưa được kiểm thử ở đây.
