---
title: Cách mọi chunk được kiểm tra
description: Vì sao chỉ hook của federation không đủ để kiểm tra một mini app, và cách hot-update chạy mọi file của bản phát hành từ các URL blob: đã kiểm tra.
order: 8
---

Một bản build Vite của mini app gồm nhiều ES module: remote entry import các chunk, các chunk này import thêm chunk khác, tĩnh và bằng `import()`. Runtime federation có hook cho manifest (`fetch`) và remote entry (`loadEntry`), cùng `createScript` và `createLink` cho classic script và link. Nhưng chính trình duyệt import các chunk của remote entry: **không hook federation nào thấy chúng**. Một plugin chỉ kiểm tra entry sẽ để mọi chunk khác tải từ mạng mà không qua kiểm tra.

Import map hoặc service worker có thể chuyển hướng chúng, nhưng import map cần Chromium 89, còn service worker không dùng được trên các TV này (xem [Lưu trữ](/stack/hot-update/storage)).

Vì vậy hot-update không để trình duyệt tải bất kỳ file nào của bản phát hành.

<ol class="steps">
<li><div class="box"><b>Lúc build: ghi lại các liên kết</b><span>CLI phân tích mọi file JavaScript (bằng acorn, không phải quét văn bản) và mọi file CSS, và ghi lại chỗ mỗi file trỏ tới một file khác của bản phát hành: import tĩnh, <code>import("…")</code> với specifier hằng, <code>new URL("…", import.meta.url)</code>, các cách dùng khác của <code>import.meta</code>, <code>url()</code> của CSS. Các liên kết này (loại, vị trí, đích) là một phần của manifest đã ký. Nó từ chối bản phát hành không nạp được theo cách này.</span></div></li>
<li><div class="box"><b>Khi mở: viết lại, từ lá trở lên</b><span>hot-update có các byte của mọi file, mỗi file đã đối chiếu với SHA-256 của nó. Nó tạo một URL <code>blob:</code> cho mỗi file, bắt đầu từ lá, thay từng liên kết trong văn bản trước khi tạo URL: import tĩnh nhận URL <code>blob:</code> của đích, import động hoặc <code>new URL(…, import.meta.url)</code> nhận một lời gọi tra URL <code>blob:</code> của đích khi chạy, <code>url()</code> của CSS nhận URL <code>blob:</code> của ảnh hoặc font.</span></div></li>
<li><div class="box"><b>Runtime federation</b><span>nhận <code>mf-manifest.json</code> của mini app từ hook <code>fetch</code> của plugin (từ các byte đã kiểm tra, với <code>publicPath</code> đặt thành một URL ảo trên tên miền <code>.invalid</code>), và remote entry từ hook <code>loadEntry</code> của plugin: <code>import()</code> URL <code>blob:</code> của nó. Mọi module mà nó với tới đều là một <code>blob:</code> khác đã được kiểm tra.</span></div></li>
<li><div class="box"><b>Đóng khi lỗi</b><span>URL mà CLI không viết lại được sẽ phân giải theo base ảo <code>.invalid</code> (hoặc theo một URL <code>blob:</code>, thứ không thể làm base): nó tải thất bại thay vì tải một bản chưa kiểm tra. <code>createScript</code> và <code>createLink</code> từ chối URL của bản phát hành (<code>UNVERIFIED_LOAD</code>).</span></div></li>
</ol>

## Mỗi hook bao phủ gì

| Cái được tải | Qua | Được kiểm tra bởi |
| --- | --- | --- |
| `mf-manifest.json` của mini app | hook `fetch` của federation | phục vụ từ các byte đã kiểm tra |
| `remoteEntry.js` | hook `loadEntry` của federation | `import()` URL `blob:` đã kiểm tra của nó |
| chunk được chunk khác import | không có hook: bộ nạp module của trình duyệt | viết lại thành URL `blob:` đã kiểm tra (liên kết) |
| CSS của một expose, tài nguyên qua `new URL(…)` | không có hook | viết lại (liên kết) |
| entry dạng classic script, preload theo URL | `createScript`, `createLink` | bị từ chối (`UNVERIFIED_LOAD`): chỉ bản phát hành ES module |

## Đóng khi lỗi {#fail-closed}

Base ảo có dạng `http://<app>-<version>-<n>.hot-update.invalid/`. Tên miền cấp cao `.invalid` không bao giờ phân giải được, nên một URL mà CLI không ghi lại (một `import()` tính toán, một đường dẫn tạo lúc chạy) không thể ra mạng: nó thất bại, và lỗi hiện ra. Không file nào của bản phát hành từng được tải theo URL sau khi các byte đã được kiểm tra.

## Bản phát hành phải như thế nào

CLI kiểm tra tất cả (xem [Build của mini app](/stack/hot-update/mini-app-build)):

- remote entry là ES module (`remoteEntry.type: "module"`, mặc định của preset),
- không có vòng import tĩnh giữa các chunk (import động có thể tạo vòng),
- không import tĩnh hoặc import động hằng tới URL ngoài bản phát hành, và không có bare specifier,
- `base: "./"`, `build.modulePreload: false`, `build.cssCodeSplit: false`.

`import()` với specifier tính toán được giữ nguyên; nó không thể với tới file của bản phát hành mà chưa qua kiểm tra, vì lý do ở trên. CLI liệt kê chúng dưới dạng cảnh báo.
