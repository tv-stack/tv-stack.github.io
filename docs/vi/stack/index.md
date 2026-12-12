---
title: stack
description: Mini app và cập nhật nóng cho ứng dụng TV chạy trên webOS, Tizen và các engine web khác của TV, từ Chromium 68 trở lên.
order: 0
nav: tv-stack/stack
source: https://github.com/tv-stack/stack
---

Repository [tv-stack/stack](https://github.com/tv-stack/stack) chứa các package dùng chung cho ứng dụng TV: ứng dụng web chạy trên engine của TV webOS và Tizen (Chromium 68 trở lên) và các thiết bị tương tự, thường viết bằng Solid 2. Các package được phát hành dưới scope `@tv-stack`.

| Package | Là gì |
| --- | --- |
| [`@tv-stack/micro`](/stack/micro/) | Mini app trên Module Federation: một host tải các mini app triển khai riêng từ manifest của chúng, kiểm tra các dependency dùng chung, mount chúng, dùng bản dự phòng khi một mini app lỗi, và chuyển các hook của runtime federation cho plugin. |
| [`@tv-stack/hot-update`](/stack/hot-update/) | Cập nhật mini app mà không cần phát hành lại trên store: bản phát hành đã ký từ một CDN tĩnh, lưu trong IndexedDB, mọi chunk được kiểm tra trước khi chạy, áp dụng ở lần mở sau, tự quay lại khi một phiên bản không khởi động được; kèm một CLI để build và ký bản phát hành. |

## Hai package khớp với nhau thế nào

Một ứng dụng TV cài từ store là một **shell**: một trang với một ít code riêng. Với `@tv-stack/micro`, shell trở thành **host** tải các **mini app** (màn tin tức, trình phát, phần cài đặt) lúc chạy, mỗi mini app được build và triển khai riêng. Thêm `@tv-stack/hot-update`, mỗi mini app có thể nhận phiên bản mới từ CDN giữa hai lần phát hành trên store, một cách an toàn: đã ký, đã kiểm tra, và tự quay lại khi một phiên bản không khởi động được.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Gói trên store</div><div class="box"><b>Shell (host)</b><span><code>createMicroHost</code> + plugin <code>createHotUpdate</code></span></div><div class="box"><b>Bản có sẵn</b><span>một bản phát hành của mỗi mini app, để ứng dụng mở được khi không có mạng</span></div></div>
<div class="arrow">bản phát hành đã ký</div>
<div class="lane"><div class="lane-title">CDN tĩnh</div><div class="box"><b>Manifest của các kênh</b><span><code>production.json</code>, <code>beta.json</code>, ký bằng ECDSA P-256</span></div><div class="box"><b>File theo SHA-256</b><span>mọi chunk, file CSS và tài nguyên của mọi phiên bản</span></div></div>
</div><div class="caption">Shell đi kèm store; mini app cập nhật từ CDN.</div></div>

Dùng riêng `@tv-stack/micro` khi bạn muốn mini app triển khai từ máy chủ của mình và tải trực tiếp (không có bản offline, không có chữ ký). Thêm `@tv-stack/hot-update` khi ứng dụng phải mở được khi không có mạng, mọi byte chạy trên TV phải được kiểm tra, và một phiên bản hỏng phải tự quay lại.

## Chạy thử ví dụ

Repository có sẵn một ví dụ chạy được: host **shell** (`examples/host`) và mini app **hello** (`examples/hello`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` build các package, phát hành các bản ví dụ của mini app hello và khởi động:

- http://localhost:5180: shell. Nó hiện hello hai lần (trong cây Solid của nó bằng `MiniApp`, và bằng `host.mount` vào một phần tử thường); nút "missing" cho thấy bản dự phòng. hello đi qua `@tv-stack/hot-update`: bản có sẵn (1.0.0) ở lần mở đầu, rồi 2.0.0 từ CDN ví dụ sau khi tải lại trang. `?channel=beta` nhận 3.0.0, bản không bao giờ báo sẵn sàng nên bị quay lại; `?channel=next` cần cập nhật store; `?channel=kill` bật công tắc ngắt. Xoá dữ liệu của trang để bắt đầu lại như một TV mới.
- http://localhost:5182: CDN ví dụ.
- http://localhost:5181: máy chủ riêng của mini app hello. Shell tải nó từ đây, không qua hot-update, với `?direct`.

## Yêu cầu

- Các package chỉ có ESM, và dùng cú pháp và built-in mà Chromium 68 chạy được.
- Node 22.12 trở lên và pnpm 10 để phát triển repository; bất kỳ bundler nào hiểu `exports` của package để dùng các package (preset build dành cho Vite).
- Các package chưa được phát hành lên npm.
