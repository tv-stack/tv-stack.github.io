---
title: Giới hạn
description: Những gì hot-update không làm, và cái giá của nó trên TV.
order: 15
---

- **Chỉ mini app.** Shell (trang host, runtime federation, singleton dùng chung) được cập nhật qua store; config, CSP và quyền của ứng dụng cũng vậy.
- **Chỉ bản phát hành ES module**, build với `base: "./"`, không preload module và một file CSS; không có vòng import tĩnh giữa các chunk (CLI kiểm tra). Xem [Build của mini app](/stack/hot-update/mini-app-build).
- **Bộ nhớ**: mỗi lần mở giữ các file của bản phát hành dưới dạng URL `blob:` suốt vòng đời của trang, và băm tất cả trước khi chạy (`verifyOnLaunch`).
- **Mỗi lần mở một phiên bản**: phiên bản mới chạy sau khi tải lại (`applyNow()` hoặc lần mở sau), không bao giờ chạy cạnh phiên bản cũ.
- **Bản có sẵn được tin cậy**: nó đi kèm gói trên store. Nó vẫn được đối chiếu với manifest đã ký khi có crypto.
- **Không dùng đồng hồ của thiết bị**: tỷ lệ triển khai và chống phát lại dựa vào hash và `seq`, không dựa vào giờ của TV.
- **Quy định của store vẫn áp dụng**: xem [Chính sách của store](/stack/hot-update/store-policies).
