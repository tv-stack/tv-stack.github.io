---
title: Trạng thái và lỗi
description: Mọi trạng thái của HotUpdateStatus và mọi code của HotUpdateError, và nên hiển thị gì cho từng cái.
order: 14
---

## Trạng thái

`onStatus` và `status()` cho `{ state, ... }`:

| `state` | Ý nghĩa |
| --- | --- |
| `idle` | Chưa kiểm tra lần nào. |
| `checking` | Đang tải manifest của kênh. |
| `downloading` | Đang tải file: `version`, `done` và `total` byte. |
| `ready` | `version` đã được lưu và chạy ở lần mở sau (hoặc khi `applyNow()`). |
| `up-to-date` | `version` của kênh đang chạy rồi. |
| `needs-store-update` | `version` của kênh cần shell mới hơn (`reason.minShell`) hoặc singleton dùng chung mới hơn (`reason.issues`). |
| `not-in-rollout` | Thiết bị nằm ngoài tỷ lệ triển khai của bản phát hành. |
| `rejected` | `version` của kênh đã từng không khởi động được trên thiết bị này: nó không được nhận lại. |
| `killed` | Công tắc ngắt đang bật: bản có sẵn chạy từ lần mở sau. |
| `not-ready` | Phiên bản đã lưu đang chạy `version` đã trễ `readyTimeout`: lần mở sau sẽ quay lại. |
| `error` | Lần kiểm tra thất bại (`error` là một `HotUpdateError`); không có gì thay đổi. |

```ts
createHotUpdate({
  // …
  onStatus: (status) => {
    if (status.state === "downloading") showProgress(status.done / status.total);
    if (status.state === "ready") offerRestart(status.version);
    if (status.state === "needs-store-update") askForStoreUpdate();
  },
});
```

## Lỗi

`HotUpdateError` có `code`, `app` và `cause`:

| Code | Khi nào |
| --- | --- |
| `BAD_MANIFEST` | Manifest không phải JSON, có `format` khác, thiếu trường, có đường dẫn không an toàn, hoặc dành cho ứng dụng hay kênh khác. |
| `BAD_SIGNATURE` | Chữ ký không khớp, hoặc id khoá không nằm trong `publicKeys`. |
| `STALE` | `seq` của manifest thấp hơn giá trị thiết bị đã chấp nhận trên kênh đó (một manifest cũ bị phục vụ lại). |
| `BAD_FILE` | Kích thước hoặc SHA-256 của một file khác với manifest (khi tải về, hoặc khi mở với `verifyOnLaunch`). |
| `DOWNLOAD_FAILED` | Manifest hoặc một file không tải được (mất mạng, lỗi HTTP, CORS). |
| `NO_CRYPTO` | Không có `crypto.subtle` và không có tuỳ chọn `crypto`. Cập nhật bị tắt; bản có sẵn chạy mà không kiểm tra. |
| `STORE_FAILED` | IndexedDB lỗi (không có, đầy, hỏng). Cập nhật bị tắt; bản có sẵn chạy. |
| `LOAD_FAILED` | Một phiên bản đã lưu không tạo thành module được (thiếu file trong kho lưu). Nó bị đánh dấu hỏng; bản có sẵn chạy ngay trong lần mở đó. |
| `UNVERIFIED_LOAD` | Runtime federation yêu cầu một file của bản phát hành theo URL (classic script hoặc link) thay vì các module đã kiểm tra. |

Khi chính mini app không nạp được, cách xử lý `MicroError` thông thường của host được áp dụng (`LOAD_FAILED`, các bản dự phòng của `@tv-stack/micro`: xem [Lỗi](/stack/micro/errors)).
