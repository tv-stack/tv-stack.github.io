---
title: Lưu trữ
description: Vì sao các phiên bản được giữ trong IndexedDB, các file được dùng chung và dọn dẹp thế nào, và TV cho bao nhiêu dung lượng.
order: 10
---

Các phiên bản được giữ trong **IndexedDB**: một database, `tv-stack-hot-update`, với file lưu theo SHA-256, nên các phiên bản dùng chung những file giống nhau.

| Store | Chứa |
| --- | --- |
| `state` | phiên bản nào đang dùng, đang chờ, tốt gần nhất, hỏng; số lần mở lỗi; `seq` gần nhất của mỗi kênh; id thiết bị |
| `releases` | manifest đã ký của từng phiên bản đã lưu |
| `files` | byte của mọi file, theo SHA-256 |

## Không phải Cache Storage, không phải service worker

- webOS xoá Cache Storage và các service worker đã đăng ký khi ứng dụng bị đóng; IndexedDB thì còn.
- Ứng dụng Tizen đóng gói chạy từ URL `file:`, nơi không đăng ký được service worker.

## Dọn dẹp

Sau `markReady()` và sau mỗi lần tải về, các phiên bản không phải đang dùng, đang chờ hay tốt gần nhất bị xoá, rồi đến các file không phiên bản nào đã lưu còn dùng.

## Dung lượng

Một TV thường cho vài chục MB để lưu trữ cho một ứng dụng; hãy giữ bản phát hành nhỏ (một mini app thường vài trăm KB). Khi IndexedDB không có, đầy hoặc hỏng, cập nhật bị tắt (`STORE_FAILED`) và bản có sẵn chạy.

## Kho lưu của riêng bạn

`store` nhận bất kỳ `HotStore` nào; mặc định là `indexedDbStore()`. Các test trong repository dùng `fake-indexeddb`.
