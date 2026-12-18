---
title: "@js-stack/micro"
description: Micro-frontend trên Module Federation cho mọi ứng dụng JavaScript: host tải lúc chạy các mini app được build và triển khai riêng, từ URL manifest của chúng.
order: 1
nav: "@js-stack/micro"
source: https://github.com/tv-stack/stack
---

Micro-frontend trên Module Federation cho mọi ứng dụng JavaScript. Một **host** (shell của ứng dụng) tải các **mini app** (remote của federation) được build và triển khai riêng, lúc chạy, từ URL `mf-manifest.json` của chúng. Host và các mini app dùng chung một bản runtime của framework (`solid-js`, `react`, `vue`, ...). API của host không phụ thuộc framework; một helper render mini app trong cây Solid. Ứng dụng TV bật một preset cho engine cũ: xem [Chạy trên TV và engine cũ](/micro/old-engines).

## Nó thêm gì cho runtime federation

- **API của host**: đăng ký mini app theo tên và URL manifest, tải, mount và unmount chúng (không phụ thuộc framework), hoặc render chúng trong một cây Solid (`@js-stack/micro/solid`). Xem [Host](/micro/host).
- **Kiểm tra tương thích**: một mini app cần singleton dùng chung mới hơn bản host có sẽ bị từ chối với lỗi rõ ràng, trước khi tải bất kỳ code nào của nó. Xem [Quy tắc tương thích](/micro/compat).
- **Lỗi và bản dự phòng**: lỗi có kiểu (`MicroError` với `code`), một entry dự phòng cho từng mini app hoặc cho cả host, hook `onError`. Xem [Lỗi](/micro/errors).
- **Plugin**: một object mang cả các hook riêng của host quanh việc tải một mini app và bất kỳ hook nào của runtime federation (`beforeRequest`, `fetch`, `loadEntry`, `createScript`, `errorLoadRemote`, ...), để một package khác có thể đổi URL, phục vụ từ cache cục bộ, kiểm tra chữ ký hoặc quay lại phiên bản cũ. [`@js-stack/hot-update`](/hot-update/) là một plugin như vậy. Xem [Hook của plugin](/micro/plugin-hooks).
- **Quy ước mini app**: `defineMiniApp` và một module `./entry` được expose (`@js-stack/micro/remote`). Xem [Mini app](/micro/mini-app).
- **Preset build**: `@module-federation/vite` với các singleton lấy từ package.json và một manifest (`@js-stack/micro/vite`). `preset: "tv"` thêm output cho Chromium 68 và polyfill. Xem [Preset build](/micro/build-preset).

## Khi nào nên dùng

Dùng khi một ứng dụng (ứng dụng web, ứng dụng TV, ứng dụng desktop đóng gói) gồm nhiều phần do các nhóm khác nhau build, kiểm thử và triển khai theo lịch riêng, trong khi shell giữ nguyên: host được build không có remote nào và đăng ký chúng lúc chạy, nên một mini app được triển khai (và cập nhật) mà không phải build lại host.

Có thể bạn không cần nó cho một ứng dụng duy nhất được build và phát hành thành một bundle: khi đó runtime federation (khoảng 21 KB min+gzip) và các request thêm không mang lại gì.

## Cùng với @js-stack/hot-update {#with-hot-update}

Một ứng dụng TV cài từ store là một **shell**: một trang với một ít code riêng. Với `@js-stack/micro`, shell trở thành **host** tải các **mini app** (màn tin tức, trình phát, phần cài đặt) lúc chạy, mỗi mini app được build và triển khai riêng. Thêm `@js-stack/hot-update`, mỗi mini app có thể nhận phiên bản mới từ CDN giữa hai lần phát hành trên store, một cách an toàn: đã ký, đã kiểm tra, và tự quay lại khi một phiên bản không khởi động được.

<div class="figure"><div class="lanes">
<div class="lane"><div class="lane-title">Gói trên store</div><div class="box"><b>Shell (host)</b><span><code>createMicroHost</code> + plugin <code>createHotUpdate</code></span></div><div class="box"><b>Bản có sẵn</b><span>một bản phát hành của mỗi mini app, để ứng dụng mở được khi không có mạng</span></div></div>
<div class="arrow">bản phát hành đã ký</div>
<div class="lane"><div class="lane-title">CDN tĩnh</div><div class="box"><b>Manifest của các kênh</b><span><code>production.json</code>, <code>beta.json</code>, ký bằng ECDSA P-256</span></div><div class="box"><b>File theo SHA-256</b><span>mọi chunk, file CSS và tài nguyên của mọi phiên bản</span></div></div>
</div><div class="caption">Shell đi kèm store; mini app cập nhật từ CDN.</div></div>

Dùng riêng `@js-stack/micro` khi bạn muốn mini app triển khai từ máy chủ của mình và tải trực tiếp (không có bản offline, không có chữ ký). Thêm `@js-stack/hot-update` khi ứng dụng phải mở được khi không có mạng, mọi byte chạy trên TV phải được kiểm tra, và một phiên bản hỏng phải tự quay lại.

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
| `@js-stack/micro` | host | khoảng 1.9 KB |
| `@js-stack/micro/solid` | host, để render mini app trong Solid | thêm khoảng 80 B |
| `@js-stack/micro/remote` | entry của mini app | khoảng 130 B (không kéo theo gì của phía host) |
| `@js-stack/micro/vite` | `vite.config.js` (chỉ Node) | không gửi xuống trình duyệt |
| `@js-stack/micro/polyfills` | mã nguồn của polyfill legacy, một chuỗi | thêm khoảng 380 B (preset TV nhúng nó vào `index.html`) |

Runtime federation (`@module-federation/runtime`, khoảng 21 KB min+gzip) đã có sẵn trong mọi host: plugin build đặt nó vào. `pnpm size` trong repository đo các con số trên.

## Chạy thử ví dụ {#example}

Repository có sẵn một ví dụ chạy được: host **shell** (`examples/host`) và mini app **hello** (`examples/hello`).

```bash
pnpm install
pnpm dev
```

`pnpm dev` build các package, phát hành các bản ví dụ của mini app hello và khởi động:

- http://localhost:5180: shell. Nó hiện hello hai lần (trong cây Solid của nó bằng `MiniApp`, và bằng `host.mount` vào một phần tử thường); nút "missing" cho thấy bản dự phòng. hello đi qua `@js-stack/hot-update`: bản có sẵn (1.0.0) ở lần mở đầu, rồi 2.0.0 từ CDN ví dụ sau khi tải lại trang. `?channel=beta` nhận 3.0.0, bản không bao giờ báo sẵn sàng nên bị quay lại; `?channel=next` cần cập nhật store; `?channel=kill` bật công tắc ngắt. Xoá dữ liệu của trang để bắt đầu lại như một TV mới.
- http://localhost:5182: CDN ví dụ.
- http://localhost:5181: máy chủ riêng của mini app hello. Shell tải nó từ đây, không qua hot-update, với `?direct`.

## Yêu cầu {#requirements}

- Các package chỉ có ESM, và dùng cú pháp và built-in mà Chromium 68 chạy được, nên chạy được cả trên trình duyệt hiện tại lẫn trên TV. Output của chính ứng dụng theo config Vite của nó, hoặc Chromium 68 với `preset: "tv"`.
- Node 22.12 trở lên và pnpm 10 để phát triển repository; bất kỳ bundler nào hiểu `exports` của package để dùng các package (preset build dành cho Vite).
- Các package chưa được phát hành lên npm.
