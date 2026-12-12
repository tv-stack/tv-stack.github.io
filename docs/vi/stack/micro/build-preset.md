---
title: Preset build
description: "@tv-stack/micro/vite: @module-federation/vite với singleton, manifest và output Chromium 68 được đặt sẵn."
order: 4
---

`@tv-stack/micro/vite` là `@module-federation/vite` với các mặc định của tv-stack. Dùng nó cho host và cho từng mini app.

```js
// vite.config.js of the host
import { defineConfig } from "vite";
import { microFederation } from "@tv-stack/micro/vite";

export default defineConfig({
  plugins: [microFederation({ name: "shell" })],
});
```

```js
// vite.config.js of a mini app
export default defineConfig({
  base: "https://cdn.example.com/news/1.4.0/",
  plugins: [
    microFederation({
      name: "news",
      exposes: { "./entry": "./src/entry.tsx" },
    }),
  ],
});
```

## `microFederation(options)` đặt những gì

Nó nhận mọi tuỳ chọn của `@module-federation/vite` và đặt:

- `shared`: mỗi dependency trong package.json của ứng dụng khớp với danh sách singleton, thành một singleton với `requiredVersion` lấy từ package.json (với range `workspace:`, là `^` cộng phiên bản đã cài). Các mục bạn tự đặt trong `shared` thắng các mục này. Danh sách là `DEFAULT_SINGLETONS`: `solid-js`, `@solidjs/web`, `@solidjs/universal`, `@solidtv/solid`, `@solidtv/renderer`, `@tvui-kit/*`. Đổi nó bằng `singletons`.
- `manifest: true` (xuất `mf-manifest.json`), `dts: false`, `filename: "remoteEntry.js"`.
- `build.target`: `"chrome68"` (`TV_TARGET`) trừ khi config Vite đã đặt. Đổi bằng `buildTarget`, hoặc `false` để dùng mặc định của Vite.
- Các script mà plugin federation xuất ra dưới dạng file thường (bootstrap của host) được hạ xuống cùng target; Vite không tự hạ những file đó.
- `LEGACY_POLYFILLS` là script đầu tiên của `index.html` (xem [Engine TV cũ](/stack/micro/old-engines)). `polyfills: false` bỏ chúng đi.

## Tuỳ chọn thêm

| Tuỳ chọn | Tác dụng |
| --- | --- |
| `singletons` | Tên package (hoặc mẫu `@scope/*`) chia sẻ dạng singleton. Mặc định `DEFAULT_SINGLETONS`. |
| `root` | Thư mục chứa package.json cần đọc. Mặc định thư mục hiện tại. |
| `buildTarget` | `build.target` khi config Vite không đặt. Mặc định `"chrome68"`; `false` để dùng mặc định của Vite. |
| `polyfills` | Đặt `LEGACY_POLYFILLS` đầu tiên trong `index.html`. Mặc định `true`. |

`sharedSingletons({ root, singletons })` chỉ trả về config `shared`, cho config tự gọi `federation()`.

## JSX của Solid

Biên dịch nó bằng plugin Solid của bạn và đặt `oxc: { jsx: "preserve" }` trong config Vite, để bộ biến đổi JSX của Vite đứng ngoài (và plugin federation khi đó không đi tìm `jsx-dev-runtime` kiểu React để chia sẻ). Các ví dụ trong repository làm như vậy:

```js
export default defineConfig({
  oxc: { jsx: "preserve" },
  plugins: [solid(), microFederation({ name: "shell" })],
});
```
