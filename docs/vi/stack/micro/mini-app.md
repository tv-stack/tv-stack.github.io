---
title: Mini app
description: Viết entry của mini app bằng defineMiniApp, và triển khai nó để host nào cũng tải được.
order: 3
---

Một mini app expose một module, `./entry`, có default export là entry của nó:

```tsx
// src/entry.tsx
import { render } from "@solidjs/web";
import { defineMiniApp } from "@tv-stack/micro/remote";
import { News } from "./News";

export default defineMiniApp<{ city?: string }>({
  meta: { name: "news", version: "1.4.0", title: "News" },
  // For a Solid host: rendered by MiniApp inside the host's tree.
  component: News,
  // For any host: draw into the target the host gives, return how to undo it.
  mount(target, { props }) {
    return render(() => <News city={props.city} />, target as HTMLElement);
  },
});
```

## Entry

Entry cần `mount`, `component`, hoặc cả hai:

- `meta`: `name` (bắt buộc), `version`, `title`, và bất kỳ trường nào của riêng bạn.
- `mount(target, { props, name })`: vẽ vào `target` (một phần tử DOM, một node của renderer: bất cứ thứ gì host truyền vào) và trả về hàm `unmount`, hoặc promise của hàm đó. Host gọi nó từ `host.mount`.
- `component`: một component của framework của host. `MiniApp` của `@tv-stack/micro/solid` render nó.

Host gọi phần mà entry không có sẽ nhận lỗi `INVALID_ENTRY` (xem [Lỗi](/stack/micro/errors)).

`defineMiniApp` trả lại entry nguyên như cũ; việc của nó là kiểm tra kiểu. Nó tốn khoảng 130 byte và không kéo theo gì của phía host.

## Build

Build mini app bằng [preset build](/stack/micro/build-preset), expose `./entry`:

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

Mini app được cập nhật bằng [`@tv-stack/hot-update`](/stack/hot-update/mini-app-build) thì được build với `base: "./"` và hai thiết lập nữa.

## Triển khai {#deploying}

- Build bằng preset và tải `dist/` lên bất kỳ host tĩnh nào. Đưa cho host URL của `mf-manifest.json`.
- Đặt `base` của Vite là URL tuyệt đối nơi các file được phục vụ (`https://cdn.example.com/news/1.4.0/`), để các chunk của nó tải từ đó chứ không từ origin của host.
- Phục vụ với CORS (`Access-Control-Allow-Origin`) khi host chạy ở origin khác. Host đóng gói của ứng dụng TV thường ở `file://` hoặc một scheme riêng (gửi `Origin: null`), nên cho phép cả origin đó.
- Mỗi phiên bản một thư mục (`/news/1.4.0/`) giúp host đổi phiên bản bằng `update` và giữ các phiên bản cũ cho những host vẫn còn dùng.

## Dependency dùng chung

Mini app chạy trên bản của host cho mọi singleton dùng chung (`solid-js`, `@solidjs/web`, renderer, `@tvui-kit/*`). Hãy build nó với các phiên bản mà host có: mini app có `requiredVersion` mà phiên bản của host không đáp ứng sẽ bị từ chối (xem [Quy tắc tương thích](/stack/micro/compat)). Dependency mà host không chia sẻ được bundle cùng mini app.
