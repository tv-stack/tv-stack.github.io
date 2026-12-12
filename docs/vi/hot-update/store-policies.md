---
title: Chính sách của store
description: Store của Samsung, LG và Google Play nói gì về ứng dụng tải code về, theo chính sách của họ tại thời điểm viết.
order: 12
---

Hãy kiểm tra quy định hiện tại của từng store trước khi dựa vào cập nhật nóng. Đây là những điểm quan trọng, theo chính sách của họ tại thời điểm viết.

## Samsung (Tizen)

Samsung thường không nhận **ứng dụng hosted** (ứng dụng tải code của mình lúc chạy) trên store, trừ các trường hợp đặc biệt đã thoả thuận với **Samsung Content Manager** phụ trách tài khoản của bạn. API thiết bị của Tizen không dùng được cho ứng dụng hosted. Hãy trao đổi với Samsung trước khi lên kế hoạch cập nhật nóng cho ứng dụng Tizen; bản có sẵn giữ cho ứng dụng chạy được khi cập nhật bị tắt.

## LG (webOS)

LG có loại **hosted web app** chính thức, nơi nội dung web của ứng dụng đến từ một máy chủ; ứng dụng đóng gói có code tải về cũng chịu các quy định duyệt của họ.

## Google Play (Android TV)

Google Play cho phép ứng dụng tải về **JavaScript chạy trong WebView**; nó không cho phép tải về **code native** (dex, `.so`) hay tự cập nhật APK ngoài Play. hot-update chỉ chạy JavaScript, CSS và tài nguyên trong WebView.

## Tắt cập nhật

Cập nhật là lựa chọn của shell, không phải của mini app: một bản build cho store không nên cập nhật có thể bỏ plugin đi, hoặc trỏ nó tới một kênh không bao giờ đổi, và bản có sẵn chạy như mọi ứng dụng đóng gói.
