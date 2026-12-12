---
title: "@tv-stack/micro"
description: Một lớp mỏng trên Module Federation cho ứng dụng TV: host tải lúc chạy các mini app được build và triển khai riêng, từ URL manifest của chúng.
order: 1
nav: "@tv-stack/micro"
---

Một **host** (shell của ứng dụng TV) tải các **mini app** (remote của federation) được build và triển khai riêng, lúc chạy, từ URL `mf-manifest.json` của chúng. Host và các mini app dùng chung một bản của các singleton (`solid-js`, `@solidjs/web`, `@tvui-kit/*`, ...).

## Nó thêm gì cho runtime federation

- **API của host**: đăng ký mini app theo tên và URL manifest, tải, mount và unmount chúng (không phụ thuộc framework), hoặc render chúng trong một cây Solid (`@tv-stack/micro/solid`). Xem [Host](/stack/micro/host).
- **Kiểm tra tương thích**: một mini app cần singleton dùng chung mới hơn bản host có sẽ bị từ chối với lỗi rõ ràng, trước khi tải bất kỳ code nào của nó. Xem [Quy tắc tương thích](/stack/micro/compat).
- **Lỗi và bản dự phòng**: lỗi có kiểu (`MicroError` với `code`), một entry dự phòng cho từng mini app hoặc cho cả host, hook `onError`. Xem [Lỗi](/stack/micro/errors).
- **Plugin**: một object mang cả các hook riêng của host quanh việc tải một mini app và bất kỳ hook nào của runtime federation (`beforeRequest`, `fetch`, `loadEntry`, `createScript`, `errorLoadRemote`, ...), để một package khác có thể đổi URL, phục vụ từ cache cục bộ, kiểm tra chữ ký hoặc quay lại phiên bản cũ. [`@tv-stack/hot-update`](/stack/hot-update/) là một plugin như vậy. Xem [Hook của plugin](/stack/micro/plugin-hooks).
- **Quy ước mini app**: `defineMiniApp` và một module `./entry` được expose (`@tv-stack/micro/remote`). Xem [Mini app](/stack/micro/mini-app).
- **Preset build**: `@module-federation/vite` với các singleton lấy từ package.json, một manifest, và output cho Chromium 68 (`@tv-stack/micro/vite`). Xem [Preset build](/stack/micro/build-preset).

## Khi nào nên dùng

Dùng khi một ứng dụng TV gồm nhiều phần do các nhóm khác nhau build, kiểm thử và triển khai theo lịch riêng, trong khi ứng dụng cài từ store giữ nguyên: host được build không có remote nào và đăng ký chúng lúc chạy, nên một mini app được triển khai (và cập nhật) mà không phải build lại host.

Có thể bạn không cần nó cho một ứng dụng duy nhất được build và phát hành thành một bundle: khi đó runtime federation (khoảng 21 KB min+gzip) và các request thêm không mang lại gì.

## Các phần khớp với nhau thế nào

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">shell (host)</div><div class="box"><b>vite.config.js</b><span><code>microFederation({ name: "shell" })</code></span></div><div class="box"><b>src/main.tsx</b><span><code>createMicroHost({ apps: [{ name: "news", manifest }] })</code>, rồi <code>host.mount("news", element)</code></span></div></div>
<div class="arrow">tải lúc chạy</div>
<div class="lane"><div class="lane-title">news (mini app)</div><div class="box"><b>vite.config.js</b><span><code>microFederation({ name: "news", exposes: { "./entry": "./src/entry.tsx" } })</code></span></div><div class="box"><b>src/entry.tsx</b><span><code>export default defineMiniApp({ meta, mount, component })</code></span></div><div class="box"><b>vite build → host tĩnh hoặc CDN</b><span><code>mf-manifest.json</code>, <code>remoteEntry.js</code>, <code>assets/…</code></span></div></div>
</div></div>

Một lần `host.mount("news", element)` làm gì:

<ol class="steps">
<li><div class="box"><b>Tải manifest</b><span><code>mf-manifest.json</code> liệt kê các file của mini app và phiên bản các dependency dùng chung của nó.</span></div></li>
<li><div class="box"><b>Kiểm tra tương thích</b><span>Các singleton dùng chung của nó được so với của host; nếu không khớp thì dừng ở đây, trước khi tải code.</span></div></li>
<li><div class="box"><b>Import code</b><span><code>remoteEntry.js</code> và module <code>./entry</code>; các singleton dùng chung lấy từ host.</span></div></li>
<li><div class="box"><b>Mount</b><span><code>mount(target, { props })</code> của entry vẽ vào phần tử và trả về cách gỡ nó ra.</span></div></li>
</ol>

## Các điểm import và kích thước

Mỗi phần tuỳ chọn là một subpath riêng, nên ứng dụng chỉ trả cho phần mình import:

| Import | Dùng cho | Kích thước (min+gzip, không tính runtime federation) |
| --- | --- | --- |
| `@tv-stack/micro` | host | khoảng 1.9 KB |
| `@tv-stack/micro/solid` | host, để render mini app trong Solid | thêm khoảng 80 B |
| `@tv-stack/micro/remote` | entry của mini app | khoảng 130 B (không kéo theo gì của phía host) |
| `@tv-stack/micro/vite` | `vite.config.js` (chỉ Node) | không gửi xuống trình duyệt |

Runtime federation (`@module-federation/runtime`, khoảng 21 KB min+gzip) đã có sẵn trong mọi host: plugin build đặt nó vào. `pnpm size` trong repository đo các con số trên.
