---
title: Chữ ký và hash
description: Chữ ký ECDSA P-256 trên manifest của kênh, SHA-256 của mọi file, WebCrypto và bản dự phòng bằng JavaScript.
order: 9
---

- Bản phát hành được ký bằng **ECDSA P-256 / SHA-256**: chữ ký là `r` và `s` (64 byte, base64url) trên các byte UTF-8 của chuỗi payload. Payload là toàn bộ manifest của kênh.
- SHA-256 và kích thước của mọi file được kiểm tra khi tải về và, theo mặc định, ở mỗi lần mở (`verifyOnLaunch`).
- Manifest bị từ chối khi chữ ký không khớp hoặc id khoá không biết (`BAD_SIGNATURE`), khi nó dành cho ứng dụng hoặc kênh khác hay có đường dẫn không an toàn (`BAD_MANIFEST`), và khi `seq` của nó thấp hơn giá trị thiết bị đã chấp nhận trên kênh đó (`STALE`).

## WebCrypto và `crypto.subtle`

Trong ứng dụng, `webCrypto()` dùng `crypto.subtle`. Chromium chỉ có nó trong **secure context**: `https:`, `localhost`, và các trang `file:`. Engine cũ hơn, hoặc trang phục vụ qua `http:` thường trong mạng LAN, có thể không có nó.

## Bản dự phòng bằng JavaScript

Truyền `crypto: jsCrypto` từ `@js-stack/hot-update/js-crypto`: SHA-256 và kiểm tra P-256 bằng JavaScript, khoảng 1.9 KB. Nó cần `BigInt`, có từ Chromium 67. `webCrypto() || jsCrypto` dùng của engine khi có:

```ts
import { createHotUpdate, webCrypto } from "@js-stack/hot-update";
import { jsCrypto } from "@js-stack/hot-update/js-crypto";

const updates = createHotUpdate({
  // …
  crypto: webCrypto() || jsCrypto,
});
```

Bản dự phòng được kiểm thử với chữ ký do Node tạo, và ví dụ chạy được với nó (`?jscrypto`).

## Không có crypto nào

Bản có sẵn vẫn chạy (nó đi kèm gói trên store), không qua kiểm tra, và cập nhật bị tắt (`NO_CRYPTO`).
