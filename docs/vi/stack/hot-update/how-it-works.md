---
title: Các phần khớp với nhau thế nào
description: Gói trên store, CDN và IndexedDB, và những gì xảy ra mỗi lần mở ứng dụng và khi chạy ngầm.
order: 1
---

Có ba nơi giữ các phiên bản của một mini app:

- **gói trên store**, do store của TV cài: code của shell và **bản có sẵn** của mỗi mini app, kèm manifest đã ký,
- **CDN**, bất kỳ host tĩnh nào có bật CORS: manifest đã ký của các kênh và mọi file của mọi phiên bản, theo hash nội dung,
- **IndexedDB** trên TV: các phiên bản đã tải về, file của chúng lưu theo SHA-256.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Gói trên store</div><div class="box"><b>index.html, code của shell</b><span>host + hot-update; các khoá công khai</span></div><div class="box"><b>builtin/news/</b><span><code>builtin.json</code> + <code>files/</code>: bản có sẵn (1.0.0)</span></div><div class="box"><b>Config</b><span>CSP cho phép <code>blob:</code> và CDN</span></div></div>
<div class="arrow left">fetch</div>
<div class="lane"><div class="lane-title">CDN tĩnh (bật CORS)</div><div class="box"><b>news/production.json, news/beta.json</b><span>manifest đã ký của các kênh, cache ngắn</span></div><div class="box"><b>news/files/&lt;sha256&gt;.js|.css|.png</b><span>mọi file theo nội dung, cache vĩnh viễn</span></div><div class="box"><b>news/versions/&lt;version&gt;.json</b><span>từng phiên bản đã build, chưa ký</span></div></div>
</div><div class="caption">Thư mục CDN do <code>hot-update build</code> và <code>publish</code> ghi, trong CI, bằng khoá bí mật.</div></div>

## Khi mở ứng dụng

<ol class="steps">
<li><div class="box"><b>Chọn phiên bản</b><span>phiên bản đang chờ trở thành phiên bản dùng; phiên bản lỗi bị quay lại; nếu không thì bản có sẵn (xem <a href="/stack/hot-update/launch">Chọn phiên bản khi mở ứng dụng</a>).</span></div></li>
<li><div class="box"><b>Kiểm tra lại</b><span>nạp các file của phiên bản đã chọn, kiểm tra mọi SHA-256 và chữ ký của manifest.</span></div></li>
<li><div class="box"><b>Chạy từ các byte đã kiểm tra</b><span>tạo module <code>blob:</code> từ các file; runtime federation import entry (xem <a href="/stack/hot-update/verification">Cách mọi chunk được kiểm tra</a>).</span></div></li>
</ol>

## Sau đó, chạy ngầm

<ol class="steps">
<li><div class="box"><b>Kiểm tra kênh</b><span>tải <code>&lt;channel&gt;.json</code>, kiểm tra chữ ký, tỷ lệ triển khai, công tắc ngắt và tương thích.</span></div></li>
<li><div class="box"><b>Tải về</b><span>tải các file chưa có, kiểm tra từng file, lưu lại; trạng thái thành <code>ready</code> cho lần mở sau.</span></div></li>
<li><div class="box"><b>Báo sẵn sàng</b><span>mini app đang chạy gọi <code>markReady()</code>: nó trở thành phiên bản tốt gần nhất, và các phiên bản không còn gì trỏ tới bị xoá.</span></div></li>
</ol>

## Việc diễn ra ở đâu

| Bước | Hàm |
| --- | --- |
| Chọn phiên bản khi mở | `decideLaunch` (thuần, được export) |
| Kiểm tra có cần cập nhật store | `needsStoreUpdate` (`minShell` và `checkShared` của micro) |
| Kiểm tra manifest | chữ ký, cấu trúc, ứng dụng, kênh, `seq` |
| Nạp code | các hook `beforeLoadApp`, `fetch` và `loadEntry` của plugin |
| Lưu trữ | `indexedDbStore()` (database `tv-stack-hot-update`) |
| Công cụ phát hành | CLI `hot-update` và `@tv-stack/hot-update/node` |
