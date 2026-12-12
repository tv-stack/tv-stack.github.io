---
title: Engine TV cũ
description: hot-update cần gì từ Chromium 68, CI kiểm tra gì, và điều gì chỉ thiết bị thật mới xác nhận được.
order: 13
---

Mục tiêu là Chromium 68 trở lên, giống [`@tv-stack/micro`](/stack/micro/old-engines):

- Package dùng cú pháp Chromium 68 chạy được và không gọi built-in nào mới hơn (`pnpm legacy`).
- Module script `blob:`, `import()` một URL `blob:`, `getAllKeys` của IndexedDB, `TextDecoder` và ECDSA của WebCrypto đều có trong Chromium 68. `jsCrypto` cần `BigInt` (Chromium 67).

## CI kiểm tra gì

Unit test (Vitest, IndexedDB giả) cho việc kiểm tra manifest, chữ ký (WebCrypto và bản dự phòng JavaScript, đối chiếu với chữ ký của Node), chọn phiên bản, tỷ lệ triển khai, quay lại, từ chối do không tương thích, CLI và việc viết lại liên kết.

Ví dụ trong Chrome headless (phiên bản hiện tại):

- bản có sẵn, việc tải về, và mở lại trên phiên bản đã lưu từ các module `blob:` mà không tải file nào,
- mở khi không có mạng,
- manifest và file bị sửa đều bị từ chối,
- quay lại một phiên bản không bao giờ gọi `markReady()`,
- "cần cập nhật store", công tắc ngắt,
- crypto bằng JavaScript,
- cả hai phiên bản dưới CSP của `hot-update csp`.

## Điều chỉ thiết bị thật mới xác nhận được

- nạp module `blob:` và `import()` URL `blob:` trên engine của từng nền tảng,
- `crypto.subtle` trong trang `file:` (Tizen) và trong ứng dụng webOS,
- IndexedDB còn giữ dữ liệu sau khi đóng ứng dụng, và hạn mức của nó,
- `XMLHttpRequest` đọc bản có sẵn từ gói,
- các thiết lập `config.xml`, `appinfo.json` và WebView ở trang [Nền tảng](/stack/hot-update/platforms),
- thời gian băm và kiểm tra một bản phát hành trên một TV chậm.
