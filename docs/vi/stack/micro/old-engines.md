---
title: Engine TV cũ
description: Build làm gì cho Chromium 68, CI kiểm tra gì, và điều gì chỉ thiết bị thật mới xác nhận được.
order: 8
---

Mục tiêu là **Chromium 68** trở lên: engine web của TV webOS và Tizen những năm gần đây.

## Build làm gì

- Package dùng cú pháp mà Chromium 68 chạy được (build với `transform.target: "chrome68"`).
- [Preset](/stack/micro/build-preset) đặt `build.target: "chrome68"` và hạ các script riêng của plugin federation.
- `LEGACY_POLYFILLS`, script đầu tiên trên trang của host, định nghĩa những gì Solid 2 và runtime federation gọi mà Chromium 68 thiếu, mỗi thứ chỉ khi chưa có:

| Built-in | Có trong Chromium từ |
| --- | --- |
| `globalThis` | 71 |
| `queueMicrotask` | 71 |
| `Array.prototype.flat`, `flatMap` | 69 |
| `Object.fromEntries` | 73 |

Mini app chạy trên trang của host và không cần thêm gì. Remote dạng ES module cần `<script type="module">` và `import()` động: Chromium 63 trở lên.

## CI kiểm tra gì

- `pnpm legacy` phân tích mọi file đã build của package và của host và mini app ví dụ (gồm cả runtime federation và các chunk dùng chung) như ES2020 không có optional chaining và `??` (nên cũng không có top-level await, class field hay logical assignment), quét tìm built-in mới hơn Chromium 68 ngoài những cái đã polyfill, và kiểm tra rằng mọi `index.html` đã build bắt đầu bằng polyfill.
- `pnpm example:check` chạy ví dụ đã build trong Chrome headless (phiên bản hiện tại): tải, render, mount, unmount, bản dự phòng, singleton dùng chung chỉ tải một lần, từ chối do không tương thích.

## Điều chưa được kiểm tra

Chạy trên Chromium 68 thật hoặc trên thiết bị webOS hay Tizen. Kiểm tra legacy là kiểm tra tĩnh: một built-in không có trong danh sách của nó, hoặc một lời gọi mà nó không thấy trong văn bản, sẽ lọt qua. Hãy thử mỗi bản phát hành mới trên thiết bị cũ nhất mà bạn hỗ trợ.
