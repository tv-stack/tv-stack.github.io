---
title: "@js-stack/hot-update"
description: Cập nhật phần web của ứng dụng TV mà không cần phát hành lại trên store, dưới dạng một plugin của host @js-stack/micro.
order: 2
nav: "@js-stack/hot-update"
source: https://github.com/tv-stack/stack
---

`@js-stack/hot-update` cập nhật **phần web** của một ứng dụng TV (JavaScript, CSS và tài nguyên của nó) mà không cần phát hành lại trên store. Nó là một plugin của host [`@js-stack/micro`](/micro/): mỗi mini app (một remote của Module Federation) có thể nhận phiên bản mới từ một CDN tĩnh, trong khi shell mà store đã cài giữ nguyên.

## Nó làm gì

- **Offline trước tiên.** Gói trên store mang theo một **bản có sẵn** đầy đủ của mỗi mini app. Phiên bản mới được tải ngầm, kiểm tra, lưu trong IndexedDB, và chạy từ **lần mở sau** (hoặc ngay lập tức với `applyNow()`). Không có mạng, hoặc CDN hỏng, ứng dụng vẫn mở bằng phiên bản đã lưu hoặc bản có sẵn.
- **Bản phát hành có chữ ký.** Một bản phát hành là một manifest (phiên bản, kênh, phiên bản shell tối thiểu, dependency dùng chung, mọi file với SHA-256 và kích thước của nó) được ký bằng ECDSA P-256. Ứng dụng giữ khoá công khai; khoá bí mật ở lại với job phát hành. Xem [Chữ ký và hash](/hot-update/signatures).
- **Mọi chunk được kiểm tra.** Không chỉ remote entry: mọi module JavaScript, file CSS và tài nguyên của mini app chạy từ các byte có hash đã được đối chiếu với manifest đã ký. Xem [Cách mọi chunk được kiểm tra](/hot-update/verification).
- **Quay lại.** Một phiên bản mới phải gọi `markReady()` trong một khoảng thời gian. Nếu không, hoặc sau 2 lần mở liên tiếp không gọi, lần mở sau quay về phiên bản tốt gần nhất, nếu không thì về bản có sẵn, và phiên bản đó không bao giờ được nhận lại. Xem [Chọn phiên bản khi mở ứng dụng](/hot-update/launch).
- **Tương thích.** Bản phát hành cần shell mới hơn, hoặc singleton dùng chung mới hơn bản shell có, sẽ không được tải: ứng dụng báo "cần cập nhật store" và giữ phiên bản hiện tại.
- **Kênh, triển khai theo tỷ lệ, công tắc ngắt**, tất cả nằm trong manifest đã ký. Xem [Kênh, tỷ lệ triển khai và công tắc ngắt](/hot-update/channels).
- **Một CLI** (`hot-update`) build, ký và kiểm tra bản phát hành vào một thư mục để bạn tải lên bất kỳ host tĩnh nào, và in ra CSP mà gói trên store cần. Xem [Bản phát hành và CLI](/hot-update/releases).

## Những gì nó không cập nhật

Shell gốc (code riêng của gói trên store: trang host, runtime federation của nó và các singleton dùng chung như `solid-js`), config của ứng dụng (`config.xml` của Tizen, `appinfo.json` của webOS, manifest của Android), CSP và quyền của nó. Những thứ đó chỉ đổi qua cập nhật store. Hãy lên kế hoạch cho CSP của shell và origin của CDN từ đầu (xem [Nền tảng](/hot-update/platforms)), và đọc [chính sách của store](/hot-update/store-policies) trước khi dựa vào cập nhật nóng.

## Cài đặt

```bash
pnpm add @js-stack/hot-update @js-stack/micro
```

CLI `hot-update` đi kèm package (`pnpm exec hot-update --help`).

## Các điểm import và kích thước

Mỗi phần tuỳ chọn là một subpath riêng, nên ứng dụng chỉ trả cho phần mình import:

| Import | Dùng cho | Kích thước (min+gzip) |
| --- | --- | --- |
| `@js-stack/hot-update` | shell (host) | khoảng 6.4 KB, cộng thêm vào host `@js-stack/micro` |
| `@js-stack/hot-update/js-crypto` | engine hoặc trang không có `crypto.subtle` | thêm khoảng 1.9 KB |
| `@js-stack/hot-update/node` | script phát hành và CLI `hot-update` (Node) | không gửi xuống trình duyệt |

`pnpm size` trong repository đo các con số trên.

## Bắt đầu từ đâu

1. Đọc [Các phần khớp với nhau thế nào](/hot-update/how-it-works).
2. Thêm nó vào [shell](/hot-update/shell) và đặt [build của mini app](/hot-update/mini-app-build).
3. Tạo một [khoá](/hot-update/keys) và phát hành một [bản phát hành](/hot-update/releases).
4. Thiết lập config [nền tảng](/hot-update/platforms) cho gói trên store.

Để xem nó chạy, hãy chạy [ví dụ](/micro/#example) của repository: shell của nó nhận mini app hello qua `@js-stack/hot-update`, với các kênh cho thấy một lần cập nhật, một lần quay lại, một lần cần cập nhật store và công tắc ngắt.
