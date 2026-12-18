---
title: "@tv-stack/nativescript"
description: Chạy một ứng dụng @js-stack/renderer trên Apple TV qua NativeScript, từ cùng thư mục src/ với bản web, với Siri Remote thành sự kiện phím.
order: 5
nav: "@tv-stack/nativescript"
source: https://github.com/tv-stack/stack
---

`@tv-stack/nativescript` chạy một ứng dụng `@js-stack/renderer` trên **Apple TV** (tvOS). tvOS không có trình duyệt và không có WebView, nên ứng dụng chạy trong NativeScript: JavaScript trên V8 bên trong một ứng dụng native, renderer vẽ WebGL1 vào một view `@nativescript/canvas`. Ứng dụng giữ một thư mục `src/`: bản web vẫn build bằng Vite, và một project nhỏ `nativescript/` bên cạnh build ứng dụng Apple TV. Không có gì trong `src/` phải viết riêng cho nó.

Gói này còn **thử nghiệm**: hỗ trợ tvOS của NativeScript chỉ có trên các dist-tag `tvos` của npm, và `@nativescript/canvas` có bản tvOS trong các bản alpha 3.0.0.

## Nó cho bạn những gì

- **Canvas**: `createRenderer()` của chính ứng dụng nhận view `Canvas` native làm canvas.
- **Các biến toàn cục của trình duyệt**: những gì renderer và một ứng dụng web đọc mà polyfill canvas không có: sự kiện `document` và `window` hoạt động, `location` và `history` kiểu `file:` (định tuyến bằng hash vẫn chạy), `XMLHttpRequest` và `fetch` đọc file của ứng dụng theo URL tương đối. Worker ảnh từ `blob:` bị từ chối, nên renderer giải mã ảnh trên luồng chính.
- **Siri Remote**: các phím mũi tên, Select, Menu và Play/Pause thành `keydown` và `keyup` trên `document`, giữ một phím mũi tên thì lặp lại như bàn phím. `@tv-stack/focus` và các hàm xử lý phím của ứng dụng chạy không đổi.
- **Chạy nền**: không khung hình nào chạy khi ứng dụng ở chế độ nền, và `document` chuyển sang `hidden` kèm sự kiện `visibilitychange`.
- **Build**: `withTvStack`, một hàm cho `@nativescript/webpack` biên dịch `src/` giống bản build web bằng Vite (Solid JSX, alias, `import.meta.env`, `public/`).

Không có gì của gói này vào bản build web: chỉ project `nativescript/` import nó.

## Phiên bản {#versions}

| Gói                             | Phiên bản        |
| ------------------------------- | ---------------- |
| `nativescript` (CLI `ns`)       | `9.2.0-tvos.0`   |
| `@nativescript/core`            | `9.2.0-tvos.0`   |
| `@nativescript/tvos`            | `9.1.0`          |
| `@nativescript/webpack`         | `5.0.39-tvos.0`  |
| `@nativescript/canvas`          | `3.0.0-alpha.23` |
| `@nativescript/canvas-polyfill` | `3.0.0-alpha.23` |

`@nativescript/webpack` 5.0.39-tvos.0 cần `webpack` 5.111 trở xuống: ghim nó bằng `overrides`, như bên dưới.

## Project {#project}

```text
my-app/
  src/                 ứng dụng, dùng chung với bản web
  public/              font và ảnh của nó
  vite.config.js       bản build web
  nativescript/
    app/app.ts         phần khởi động
    App_Resources/     Info.plist, build.xcconfig
    nativescript.config.ts
    webpack.config.js  withTvStack(...)
    package.json
    pnpm-workspace.yaml
```

Thư mục `nativescript/` là một gốc pnpm riêng, với `node_modules` phẳng (CLI của NativeScript tìm plugin bằng cách duyệt chúng) và các gói canvas ghim vào cùng một bản alpha. File `pnpm-workspace.yaml` của nó:

```yaml
nodeLinker: hoisted
onlyBuiltDependencies:
  - "@nativescript/core"
  - "@nativescript/webpack"
  - nativescript
overrides:
  "@nativescript/canvas": 3.0.0-alpha.23
  "@nativescript/canvas-media": 3.0.0-alpha.23
  "@nativescript/canvas-svg": 3.0.0-alpha.23
  webpack: 5.111.0
```

`package.json` của nó liệt kê `@tv-stack/nativescript`, các gói trong bảng, `@solidjs/compiler` và các dependency lúc chạy của chính ứng dụng (`@js-stack/renderer`, `solid-js`, `@solidjs/universal`, và những gì `src/` import). `examples/renderer-bench/nativescript/` trong repository stack là một project đầy đủ quanh `src/` không đổi của bản benchmark renderer.

## Phần khởi động {#boot}

```ts
// nativescript/app/app.ts
import { runTvApp } from "@tv-stack/nativescript/app";

runTvApp({ entry: () => import("../../src/main") });
```

`runTvApp` nạp polyfill canvas và các shim, khởi động NativeScript với một view `Canvas` toàn màn hình, gắn nó làm canvas, đọc Siri Remote, rồi import entry. Hãy import entry bằng `import()` như trên: các biến toàn cục phải có trước khi module của ứng dụng chạy. Các tuỳ chọn gồm `search` và `hash` (`location` lúc bắt đầu), `menu`, `repeatDelay` và `repeatInterval`.

## Cấu hình webpack {#webpack}

```js
// nativescript/webpack.config.js
const webpack = require("@nativescript/webpack");
const { withTvStack } = require("@tv-stack/nativescript/webpack");

module.exports = (env) => {
  webpack.init(env);
  webpack.chainWebpack((config) => {
    withTvStack(config, {
      src: "../src",
      publicDir: "../public",
      alias: { "~": "../src" },
      stubs: ["shaka-player"],
    });
  });
  return webpack.resolveConfig();
};
```

`withTvStack` biên dịch `.tsx` và `.jsx` bằng compiler của Solid ở chế độ universal cho `@js-stack/renderer/solid`, phân giải gói với điều kiện `browser` (cấu hình gốc nhắm Node, sẽ cho bản server của Solid), lấy gói từ `node_modules` của chính project trước (một bản `solid-js` duy nhất), định nghĩa `import.meta.env` như Vite, chép `public/` vào ứng dụng, và biến mỗi gói trong `stubs` (gói không có bản Apple TV) thành một module rỗng. Nó cần Node 22.12 trở lên.

## Siri Remote {#remote}

| Nút        | `key`            | `keyCode` |
| ---------- | ---------------- | --------- |
| Mũi tên    | `ArrowUp`, ...   | 37 đến 40 |
| Select     | `Enter`          | 13        |
| Menu       | `Backspace`      | 8         |
| Play/Pause | `MediaPlayPause` | 179       |

tvOS muốn nút Menu ở màn hình đầu tiên của ứng dụng đưa về màn hình Home, và App Review có kiểm tra điều này. Mặc định (`menu: "unhandled"`), Menu được chuyển cho hệ thống khi không hàm `keydown` nào gọi `preventDefault()`: hàm xử lý Back của ứng dụng chỉ chặn mặc định khi nó đã quay lại được đâu đó. `menu: "system"` luôn chuyển Menu cho hệ thống sau khi ứng dụng đã nhận nó; `"app"` thì không bao giờ.

## Build và chạy {#run}

Trên máy Mac có Xcode và nền tảng tvOS của nó, từ `nativescript/`:

```bash
pnpm install
LC_ALL=en_US.UTF-8 pnpm exec ns run tvos --emulator --no-hmr
```

`ns build tvos` build mà không chạy. CLI cần locale UTF-8 cho các công cụ Ruby của nó. Trong simulator, các phím mũi tên, Return và Escape của máy Mac là các phím mũi tên, Select và Menu của remote.

Không có Xcode, chỉ build bundle:

```bash
pnpm exec webpack --config webpack.config.js --env tvos --env platform=tvos --env production
```

## Những gì đã kiểm thử và giới hạn {#limits}

- Unit test với NativeScript được mock: các shim, việc gắn canvas với renderer thật, sự kiện phím và `@tv-stack/focus` chạy theo chúng, remote và các chế độ Menu trên một UIKit giả, việc dừng khi chạy nền, phần khởi động và hàm webpack.
- `src/` không đổi của bản benchmark renderer được bundle bằng `@nativescript/webpack` thật với `withTvStack`.
- **Chưa chạy: build trên simulator hoặc thiết bị.** Việc đó cần Xcode.
- Không có `<video>`: không có DOM. Trình phát trên Apple TV là một view native, chưa được hỗ trợ.
- Thao tác vuốt trên bề mặt cảm ứng không được đọc; điều hướng bằng cách bấm remote.
- Không có web inspector: hãy debug trong trình duyệt trước, rồi dùng console trên simulator.

Tài liệu tham khảo đầy đủ (mọi tuỳ chọn và thành phần) là [README](https://github.com/tv-stack/stack/blob/main/packages/nativescript/README.md) của gói.
