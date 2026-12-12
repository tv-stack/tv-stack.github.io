---
title: Chạy trên TV và engine cũ
description: "Preset TV: microFederation({ preset: \"tv\" }) build cho Chromium 68 kèm polyfill và các singleton của TV. CI kiểm tra gì, và điều gì chỉ thiết bị thật mới xác nhận được."
order: 8
---

Ứng dụng TV (webOS, Tizen và các thiết bị tương tự) chạy trên engine web cũ: **Chromium 68** trở lên với TV những năm gần đây. [Preset build](/micro/build-preset) mặc định là chung cho mọi ứng dụng; hãy bật preset TV của nó trong config Vite của host và của từng mini app:

```js
// vite.config.js of the host
plugins: [microFederation({ name: "shell", preset: "tv" })],

// vite.config.js of a mini app
plugins: [
  microFederation({
    name: "news",
    preset: "tv",
    exposes: { "./entry": "./src/entry.tsx" },
  }),
],
```

## `preset: "tv"` đặt những gì {#tv-preset}

- `build.target: "chrome68"` (`TV_TARGET`), trừ khi config Vite đã đặt, và hạ các script riêng của plugin federation xuống target đó.
- `LEGACY_POLYFILLS` là script đầu tiên của `index.html`. Nó định nghĩa những gì Solid 2 và runtime federation gọi mà Chromium 68 thiếu, mỗi thứ chỉ khi chưa có (bảng bên dưới). Mini app chạy trên trang của host và không cần thêm gì; `index.html` riêng của nó cũng có polyfill, để chạy nó một mình.
- Các singleton của TV, thêm vào các singleton của framework: `TV_SINGLETONS`, gồm `@solidtv/solid`, `@solidtv/renderer` và `@tvui-kit/*`.

| Built-in | Có trong Chromium từ |
| --- | --- |
| `globalThis` | 71 |
| `queueMicrotask` | 71 |
| `Array.prototype.flat`, `flatMap` | 69 |
| `Object.fromEntries` | 73 |

Mỗi phần có thể đổi riêng. `buildTarget`, `polyfills` và `singletons` thắng preset, và khi không có preset, mỗi tuỳ chọn tự bật phần của nó:

```js
// The TV preset with a newer target
microFederation({ name: "shell", preset: "tv", buildTarget: "chrome79" });
// Only the polyfills, no preset
microFederation({ name: "shell", polyfills: true });
```

## Subpath polyfills {#polyfills}

Mã nguồn của polyfill là một subpath riêng, `@js-stack/micro/polyfills`: `LEGACY_POLYFILLS`, một chuỗi cho script thường. Preset Vite chỉ tải nó khi polyfill được bật, và ứng dụng không import nó thì không mang theo gì của nó (khoảng 380 B min+gzip khi có). Import nó để đặt script lên trang theo cách khác.

Bản thân package dùng cú pháp mà Chromium 68 chạy được (build với `transform.target: "chrome68"`), dù có preset hay không. Remote dạng ES module cần `<script type="module">` và `import()` động: Chromium 63 trở lên.

## CI kiểm tra gì

Host và mini app ví dụ của repository dùng `preset: "tv"`.

- `pnpm legacy` phân tích mọi file đã build của package và của host và mini app ví dụ (gồm cả runtime federation và các chunk dùng chung) như ES2020 không có optional chaining và `??` (nên cũng không có top-level await, class field hay logical assignment), quét tìm built-in mới hơn Chromium 68 ngoài những cái đã polyfill, và kiểm tra rằng mọi `index.html` đã build bắt đầu bằng polyfill.
- `pnpm example:check` chạy ví dụ đã build trong Chrome headless (phiên bản hiện tại): tải, render, mount, unmount, bản dự phòng, singleton dùng chung chỉ tải một lần, từ chối do không tương thích.

## Điều chưa được kiểm tra

Chạy trên Chromium 68 thật hoặc trên thiết bị webOS hay Tizen. Kiểm tra legacy là kiểm tra tĩnh: một built-in không có trong danh sách của nó, hoặc một lời gọi mà nó không thấy trong văn bản, sẽ lọt qua. Hãy thử mỗi bản phát hành mới trên thiết bị cũ nhất mà bạn hỗ trợ.
