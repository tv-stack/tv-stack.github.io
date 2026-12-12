---
title: Quy tắc tương thích
description: Khi nào host từ chối một mini app vì nó cần singleton dùng chung mới hơn, được kiểm tra trước khi tải bất kỳ code nào của nó.
order: 6
---

Khi một mini app được tải từ `mf-manifest.json` của nó, host so danh sách `shared` trong manifest với các phiên bản dùng chung của mình (`host.shared()`), trước khi tải bất kỳ code nào của mini app. Việc kiểm tra chạy trong hook `loadRemoteSnapshot` của runtime federation: manifest đã được phân tích, chưa có code nào được tải.

## Thế nào là một vấn đề

Một dependency là một **vấn đề** khi tất cả các điều sau đúng:

1. Host cung cấp nó (nó có trong `shared` của host).
2. Nó là singleton ở ít nhất một bên (mini app sẽ chạy trên bản của host).
3. Mini app có `requiredVersion`, và phiên bản của host nằm ngoài range đó.

Các range được hiểu: `^2.1.0` (ít nhất 2.1.0 và dưới 3), `~2.0.1`, `>=2 <3`, `2.x`, và `a || b`.

Không phải vấn đề:

- dependency mà host không cung cấp (mini app tải bản riêng của nó),
- dependency không phải singleton ở cả hai bên (mỗi bên nhận một phiên bản phù hợp),
- `requiredVersion` thiếu hoặc là `false`.

## Điều gì xảy ra

Với `compat: "error"` (mặc định), lần tải thất bại với `MicroCompatError` (code `INCOMPATIBLE`):

```text
Mini app "news" needs newer shared dependencies than this host has:
  - solid-js: needs ^2.1.0, the host has 2.0.5
Update the host app, or build the mini app against the host's versions.
```

`issues` của nó liệt kê `{ name, required, host }` cho từng mục. Các bản dự phòng chạy như với mọi lần tải lỗi.

| `compat` | Tác dụng |
| --- | --- |
| `"error"` | Từ chối mini app (mặc định). |
| `"warn"` | Ghi log các vấn đề và vẫn tải. |
| `"off"` | Không kiểm tra. |

## Kiểm tra trong script của bạn

`checkShared(host, remote)` và `satisfies(version, range)` được export để bạn tự kiểm tra, ví dụ trong script triển khai: từ chối phát hành một mini app mà các host ngoài thực tế không chạy được. `@tv-stack/hot-update` dùng `checkShared` theo cùng cách trước khi tải một bản phát hành (xem [Tương thích: khi nào cần cập nhật store](/stack/hot-update/channels#compat)).

Mini app đăng ký bằng URL `remoteEntry.js` (không có manifest) không được kiểm tra.
