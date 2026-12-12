---
title: Preset build
description: "@js-stack/micro/vite: @module-federation/vite với singleton của framework và manifest được đặt sẵn, cùng một preset tuỳ chọn cho TV."
order: 4
---

`@js-stack/micro/vite` là `@module-federation/vite` với các mặc định của js-stack. Dùng nó cho host và cho từng mini app, với bất kỳ framework nào.

```js
// vite.config.js of the host
import { defineConfig } from "vite";
import { microFederation } from "@js-stack/micro/vite";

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

Với ứng dụng chạy trên TV hoặc engine cũ khác, thêm `preset: "tv"` vào cả hai: xem [Chạy trên TV và engine cũ](/micro/old-engines).

## `microFederation(options)` đặt những gì {#sets}

Nó nhận mọi tuỳ chọn của `@module-federation/vite` và đặt:

- `shared`: mỗi dependency (hoặc peer dependency) trong package.json của ứng dụng khớp với danh sách singleton, thành một singleton với `requiredVersion` lấy từ package.json (với range `workspace:`, là `^` cộng phiên bản đã cài). Framework mà ứng dụng không phụ thuộc thì không được chia sẻ. Các mục bạn tự đặt trong `shared` thắng các mục này.
- Danh sách là `DEFAULT_SINGLETONS`, chỉ gồm runtime của framework: `solid-js`, `@solidjs/*`, `react`, `react-dom`, `vue`. Đổi nó bằng `singletons`.
- `manifest: true` (xuất `mf-manifest.json`), `dts: false`, `filename: "remoteEntry.js"`.
- Các script mà plugin federation xuất ra dưới dạng file thường (bootstrap của host) được hạ xuống `build.target` của Vite; Vite không tự hạ những file đó.

Nó để `build.target` cho Vite (mặc định của Vite, hoặc giá trị config của bạn đặt) và không thêm polyfill nào, trừ khi bạn yêu cầu.

## Tuỳ chọn {#options}

| Tuỳ chọn | Tác dụng | Mặc định |
| --- | --- | --- |
| `preset` | `"tv"`: các mặc định cho TV và engine cũ (xem [Chạy trên TV và engine cũ](/micro/old-engines)). Các tuỳ chọn bên dưới thắng nó. | không có |
| `singletons` | Tên package (hoặc mẫu `@scope/*`) chia sẻ dạng singleton. Thay cả danh sách. | `DEFAULT_SINGLETONS`; với `"tv"`, thêm `TV_SINGLETONS` |
| `buildTarget` | `build.target` khi config Vite không đặt. `false` để dùng mặc định của Vite. | `false`; với `"tv"`, `"chrome68"` (`TV_TARGET`) |
| `polyfills` | Đặt `LEGACY_POLYFILLS` đầu tiên trong `index.html`. | `false`; với `"tv"`, `true` |
| `root` | Thư mục chứa package.json cần đọc. | thư mục hiện tại |

`sharedSingletons({ root, singletons, preset })` chỉ trả về config `shared`, cho config tự gọi `federation()`.

## Framework khác {#frameworks}

Mini app React hay Vue được build theo cùng cách: `react`, `react-dom` và `vue` được chia sẻ khi ứng dụng phụ thuộc vào chúng, và `mount` trong entry của nó render vào target mà host đưa.

```tsx
// src/entry.tsx of a React mini app
import { createRoot } from "react-dom/client";
import { defineMiniApp } from "@js-stack/micro/remote";
import { News } from "./News";

export default defineMiniApp<{ city?: string }>({
  meta: { name: "news", version: "1.4.0" },
  mount(target, { props }) {
    const root = createRoot(target as HTMLElement);
    root.render(<News city={props.city} />);
    return () => root.unmount();
  },
});
```

## JSX của Solid

Biên dịch nó bằng plugin Solid của bạn và đặt `oxc: { jsx: "preserve" }` trong config Vite, để bộ biến đổi JSX của Vite đứng ngoài (và plugin federation khi đó không đi tìm `jsx-dev-runtime` kiểu React để chia sẻ). Các ví dụ trong repository làm như vậy:

```js
export default defineConfig({
  oxc: { jsx: "preserve" },
  plugins: [solid(), microFederation({ name: "shell" })],
});
```
