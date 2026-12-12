---
title: Kênh, tỷ lệ triển khai và công tắc ngắt
description: Manifest đã ký của kênh, triển khai theo tỷ lệ, công tắc ngắt, và kiểm tra tương thích quyết định khi nào cần cập nhật store.
order: 6
---

Mỗi kênh là một file đã ký, `<url><channel>.json`. Payload của nó là bản phát hành (phiên bản, các file, `minShell`, dependency dùng chung) cộng thêm:

| Trường | Ý nghĩa |
| --- | --- |
| `channel` | Kênh mà nó dành cho. Thiết bị từ chối manifest của kênh khác (không thể chép từ `beta.json` sang `production.json`). |
| `seq` | Tăng sau mỗi lần phát hành (CLI dùng thời gian tính bằng ms). Thiết bị từ chối giá trị thấp hơn giá trị nó đã thấy: một manifest cũ đã ký không thể bị phát lại. |
| `rollout` | Phần trăm thiết bị (0 đến 100, hai chữ số thập phân). Nhóm của một thiết bị là hash của id thiết bị, ứng dụng và phiên bản: tăng phần trăm chỉ thêm thiết bị. |
| `killSwitch` | `true`: thiết bị ngừng cập nhật và chạy bản có sẵn từ lần mở sau, cho đến khi một manifest không có nó được phát hành. |

Payload được ký là toàn bộ manifest của kênh, nên mọi trường mà thiết bị tin đều nằm dưới chữ ký.

## Kênh

Mỗi thiết bị theo một kênh (tuỳ chọn `channel`, mặc định `"production"`). Để ứng dụng chọn nó: một màn hình cài đặt, hoặc một danh sách id thiết bị beta. Phát hành một phiên bản lên `beta` trước, rồi đẩy lên:

```bash
pnpm exec hot-update publish --out release/news --channel beta --version 1.5.0
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --rollout 10
```

## Triển khai theo tỷ lệ

`--rollout 10` phát hành phiên bản tới khoảng 10% số thiết bị trên kênh. Nhóm của mỗi thiết bị đến từ hash của `deviceId` (mặc định là id ngẫu nhiên tạo một lần rồi lưu), ứng dụng và phiên bản, nên các thiết bị đã nằm trong vẫn nằm trong khi phần trăm tăng, và không cần đồng hồ của TV. Thiết bị nằm ngoài tỷ lệ báo `not-in-rollout` và giữ phiên bản hiện tại.

## Công tắc ngắt

```bash
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --kill-switch
```

Thiết bị thấy nó sẽ ngừng cập nhật và chạy bản có sẵn từ lần mở sau (trạng thái `killed`), cho đến khi một manifest không có nó được phát hành.

Trỏ một kênh tới số phiên bản của bản có sẵn sẽ đưa thiết bị về bản có sẵn mà không cần công tắc ngắt.

## Tương thích: khi nào cần cập nhật store {#compat}

Trước khi tải về, bản phát hành được kiểm tra với shell:

- `minShell` (`--min-shell` của CLI): `shellVersion` của shell phải ít nhất bằng giá trị này.
- `shared`: các dependency dùng chung mà mini app được build cùng (từ `mf-manifest.json` của nó), kiểm tra theo quy tắc của `@tv-stack/micro` (`checkShared`, xem [Quy tắc tương thích](/stack/micro/compat)): một singleton mà shell cung cấp phải nằm trong `requiredVersion` của mini app.

Khi một trong hai không đạt, trạng thái là `needs-store-update` kèm lý do, không có gì được tải về, và phiên bản hiện tại được giữ. Kiểm tra tương thích riêng của host micro vẫn chạy khi nạp.
