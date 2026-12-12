---
title: Giới hạn
description: Những gì @tv-stack/micro không làm, và các phiên bản nó được kiểm thử cùng.
order: 9
---

- **Code không bao giờ được gỡ khỏi bộ nhớ.** `update` tải các module của phiên bản mới bên cạnh các module cũ; module cũ ở lại trong bộ nhớ đến khi trang tải lại. Đổi phiên bản nhiều lần trong một phiên làm bộ nhớ tăng.
- **Không nâng cấp singleton lúc chạy được.** Bản `solid-js` của host (và mọi singleton dùng chung) là bản mà mọi mini app dùng. Mini app cần bản mới hơn phải chờ cập nhật host (store); [kiểm tra tương thích](/stack/micro/compat) nói rõ điều đó.
- **Mỗi trang một host.** Instance federation là toàn cục trên trang.
- **CORS.** Host tải manifest và module của từng mini app từ origin khác.
- **Không có manifest thì không kiểm tra tương thích.** URL `remoteEntry.js` bỏ qua bước này.
- **Hook không thấy mọi chunk** của một remote dạng ES module (xem [Hook của plugin](/stack/micro/plugin-hooks#what-hooks-cannot-see)); `@tv-stack/hot-update` giải quyết điều này.

## Phiên bản

Được kiểm thử với `@module-federation/runtime` 2.9.7 và `@module-federation/vite` 1.26.0 (ghim trong package.json). Preset né một lỗi của phiên bản plugin đó: ở chế độ dev nó chia sẻ một danh sách có sẵn các subpath kiểu Solid 1 của `solid-js` (`solid-js/web`, `/store`, `/jsx-dev-runtime`, ...), mà Solid 2 không có; preset đặt `shareKey` rõ ràng cho từng singleton, điều này tắt danh sách đó.
