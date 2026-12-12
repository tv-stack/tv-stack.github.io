---
title: Build của mini app
description: Ba thiết lập Vite giúp mọi file của mini app được nạp từ các byte đã kiểm tra, và những gì CLI từ chối.
order: 3
---

Build mini app bằng [preset của micro](/micro/build-preset) như thường lệ, cộng ba thiết lập để mọi file được nạp từ các byte đã kiểm tra:

```js
// vite.config.js of the mini app, for releases
export default defineConfig({
  base: "./", // relative URLs: resolved against each module, which hot-update rewrites
  build: {
    modulePreload: false, // no <link rel="modulepreload"> to URLs outside the verified modules
    cssCodeSplit: false, // one CSS file, loaded by the remote entry through new URL(…, import.meta.url)
  },
  plugins: [
    microFederation({
      name: "news",
      preset: "tv",
      exposes: { "./entry": "./src/entry.tsx" },
    }),
  ],
});
```

| Thiết lập | Lý do |
| --- | --- |
| `base: "./"` | Mọi URL mà build ghi ra đều tương đối với module dùng nó, nên CLI ghi lại được thành một liên kết và hot-update trỏ được nó tới một URL `blob:` đã kiểm tra. |
| `build.modulePreload: false` | Hàm preload của Vite sẽ thêm `<link rel="modulepreload">` tới các URL trên mạng. |
| `build.cssCodeSplit: false` | Một file CSS, được entry với tới bằng `new URL(…, import.meta.url)`, là một liên kết mà CLI ghi lại. |

`preset: "tv"` không thuộc ba thiết lập đó: nó là output cho TV của preset micro (Chromium 68, polyfill), đặt giống vậy trong config của shell. Xem [Chạy trên TV và engine cũ](/micro/old-engines).

## Bản phát hành phải như thế nào

Remote entry phải là ES module (mặc định của preset). CLI từ chối một bản build mà nó không kiểm tra được và nói lý do:

- **Vòng import tĩnh giữa các chunk.** URL `blob:` của một module được tạo sau URL của những gì nó import, nên một vòng không có thứ tự. Rolldown hiếm khi tạo ra vòng; nếu CLI báo, hãy đổi cách chia chunk (`build.rollupOptions.output.manualChunks` hoặc `advancedChunks`). Import động có thể tạo vòng.
- **Import một URL nằm ngoài bản phát hành**, tĩnh hoặc import động với specifier hằng.
- **Một bare specifier** (`import "solid-js"` còn sót lại trong output).

Với `base` tuyệt đối, CLI cảnh báo: các import dưới base đó được viết lại, nhưng URL preload mà Vite tính lúc chạy sẽ trỏ ra mạng.

`import()` với specifier tính toán được giữ nguyên (runtime federation có vài cái như vậy, cho các remote khác); nó không thể với tới một file của bản phát hành mà chưa qua kiểm tra (xem [Đóng khi lỗi](/hot-update/verification#fail-closed)). CLI liệt kê chúng dưới dạng cảnh báo.

## Hai bản build của một mini app

Mini app chỉ được tải bằng `@js-stack/micro` thì build với `base` tuyệt đối; để cập nhật nóng, cùng code đó được build với `base: "./"` và các thiết lập trên. Ví dụ trong repository làm vậy trong `examples/host/scripts/release.mjs`: nó build hello bằng `build()` của Vite với các thiết lập ghi đè đó, mỗi phiên bản một lần.
