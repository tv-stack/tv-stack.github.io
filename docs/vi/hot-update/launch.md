---
title: Chọn phiên bản khi mở ứng dụng
description: Mỗi lần mở chọn bản có sẵn, phiên bản đang chờ, đang dùng hay tốt gần nhất thế nào, và khi nào một phiên bản bị quay lại.
order: 7
---

Ở mỗi lần mở, trước khi mini app được nạp, `decideLaunch` (thuần, được export) chọn cái sẽ chạy:

<ol class="steps">
<li><div class="box"><b>Công tắc ngắt đang bật</b><span>(thấy trong manifest gần nhất): bản có sẵn.</span></div></li>
<li><div class="box"><b>Có phiên bản đang chờ</b><span>(tải về ở lần mở trước) trở thành phiên bản đang dùng, với 0 lần mở lỗi.</span></div></li>
<li><div class="box"><b>Phiên bản đang dùng bị lỗi</b><span>nó trễ <code>readyTimeout</code> ở lần mở trước, hoặc được mở <code>maxFailedStarts</code> lần (2) liên tiếp mà không có <code>markReady()</code>: ứng dụng bị crash, treo hoặc bị đóng trước khi chạy được. Nó bị đánh dấu hỏng, và phiên bản tốt gần nhất chạy nếu vẫn còn lưu, nếu không thì bản có sẵn.</span></div></li>
<li><div class="box"><b>Còn lại</b><span>phiên bản đã lưu đang dùng, hoặc bản có sẵn khi chưa lưu gì. Lần mở của một phiên bản đã lưu được đếm cho tới khi có <code>markReady()</code>.</span></div></li>
</ol>

Khi nạp, chữ ký manifest của phiên bản đã lưu và SHA-256 của mọi file được kiểm tra lại (`verifyOnLaunch`, bật mặc định). Nếu thất bại (kho lưu bị hỏng), phiên bản bị đánh dấu hỏng và bản có sẵn chạy ngay trong lần mở đó.

## Phiên bản hỏng

Phiên bản bị đánh dấu hỏng không bao giờ được dùng hay tải lại trên thiết bị đó (lần kiểm tra sau báo `rejected`). Hãy phát hành bản sửa dưới một phiên bản mới.

## `launch()` cho biết gì

`updates.launch()` (và promise của `start()`) cho biết cái gì đang chạy:

```ts
interface Launch {
  version: string;
  source: "builtin" | "stored";
  // Set when this launch went back from a stored version: which one and why
  // (to is null when the built-in copy runs).
  rolledBack?: {
    from: string;
    to: string | null;
    reason: "not-ready" | "failed-starts" | "load-failed" | "killed";
  };
  // Set when a downloaded version became active at this launch.
  applied?: string;
}
```

## Bộ đếm giờ sẵn sàng

Phiên bản đã lưu có `readyTimeout` mili giây (mặc định 30000) để gọi `markReady()`. Khi nó trễ, trạng thái thành `not-ready` và lần mở sau quay lại. `readyTimeout: 0` tắt bộ đếm giờ; `maxFailedStarts` vẫn bắt được phiên bản không bao giờ chạy được tới đó.

## Diễn biến của một lần cập nhật

| Lần mở | Chạy | Trong lúc đó |
| --- | --- | --- |
| 1 | bản có sẵn 1.0.0 | 2.0.0 được tải về và kiểm tra: `ready` |
| 2 | 2.0.0 (đang chờ → đang dùng) | nó gọi `markReady()`: 2.0.0 là phiên bản tốt gần nhất |
| 3 | 2.0.0 | 2.1.0 được tải về |
| 4 | 2.1.0 | nó không bao giờ gọi `markReady()`: `not-ready` |
| 5 | 2.0.0 (quay lại từ 2.1.0) | 2.1.0 hỏng: `rejected` nếu kênh vẫn trỏ tới nó |
