---
title: Host
description: Tạo host, đăng ký mini app, tải và mount chúng, và render chúng trong một cây Solid.
order: 2
---

Host là shell của ứng dụng TV. Nó được build không có remote nào: nó đăng ký mini app lúc chạy, theo tên và URL manifest.

```ts
import { createMicroHost } from "@tv-stack/micro";

const host = createMicroHost({
  apps: [
    {
      name: "news",
      manifest: "https://cdn.example.com/news/1.4.0/mf-manifest.json",
    },
  ],
  fallback: (error) => ({
    mount(target) {
      (target as HTMLElement).textContent =
        `News is not available (${error.code}).`;
    },
  }),
  onError: (error) => report(error.code, error.app, error.message),
});

const news = await host.mount("news", document.getElementById("slot"), {
  city: "Hanoi",
});
// later
news.unmount();
```

## `createMicroHost(options)` {#create-micro-host}

| Tuỳ chọn | Kiểu | Tác dụng |
| --- | --- | --- |
| `apps` | `MiniAppConfig[]` | Các mini app đăng ký ngay. |
| `fallback` | `(error: MicroError) => MiniAppEntry \| undefined` | Entry dùng khi một mini app không có bản dự phòng riêng mà tải lỗi hoặc bị từ chối. Trả về `undefined` để giữ lỗi. |
| `onError` | `(error: MicroError) => void` | Được gọi với mọi lỗi tải hoặc mount, kể cả khi sau đó một bản dự phòng thay thế. |
| `plugins` | `MicroPlugin[]` | Hook của host và hook của runtime federation (xem [Hook của plugin](/stack/micro/plugin-hooks)). |
| `compat` | `"error" \| "warn" \| "off"` | Làm gì với một mini app cần singleton dùng chung mới hơn. Mặc định `"error"`: từ chối nó. `"warn"` ghi log các vấn đề rồi vẫn tải. |
| `shared` | `Record<string, string \| HostShared>` | Phiên bản dùng chung của host, theo package. Mặc định: đọc từ instance federation (phần `shared` trong build của host). Đặt để ghi đè một mục. |
| `federation` | instance hoặc `() => instance` | Instance federation dùng để tải. Mặc định: instance mà plugin build tạo ra (`getInstance()`), đọc ở lần dùng đầu; nếu không có, một instance mới tên `name`. |
| `name` | `string` | Tên instance được tạo khi chưa có. Mặc định `"host"`. |

### `MiniAppConfig`

| Trường | Là gì |
| --- | --- |
| `name` | Tên federation của mini app (`name` trong config build của nó). |
| `manifest` | URL `mf-manifest.json` của nó (nên dùng: kiểm tra tương thích đọc file này) hoặc `remoteEntry.js` (khi đó không kiểm tra tương thích). |
| `expose` | Module được expose cần tải. Mặc định `"./entry"`. |
| `fallback` | Dùng thay cho `fallback` của host với mini app này. |

## Object host

| Thành phần | Tác dụng |
| --- | --- |
| `register(app \| apps)` | Đăng ký mini app. Đăng ký lại một tên sẽ thay thế nó và bỏ những gì đã tải của nó. |
| `update(name, manifest)` | Trỏ một mini app đã đăng ký sang manifest khác (phiên bản khác). Lần `load` hoặc `mount` sau sẽ tải nó. Cái đang mount vẫn ở đó đến khi bị unmount. |
| `get(name)`, `apps()` | Các mini app đã đăng ký. |
| `load(name)` | Kiểm tra phiên bản dùng chung, tải code và resolve với entry. Entry đã tải được giữ đến khi `update` hoặc `register` thay nó; lần tải lỗi không được giữ, nên lần gọi sau thử lại. |
| `mount(name, target, props?)` | `load`, rồi `mount(target, { props, name })` của entry. Resolve với `{ entry, unmount }`. Gọi `unmount` hai lần vẫn an toàn. |
| `use(...plugins)` | Thêm plugin; các hook federation của chúng được đăng ký lên instance ngay. |
| `shared()` | Các phiên bản dùng chung mà kiểm tra tương thích so sánh. |
| `federation` | Instance federation. |

## Khi tải lỗi

Host thử lần lượt:

1. `loadAppError` của từng plugin (xem [Hook của plugin](/stack/micro/plugin-hooks)),
2. `fallback` của mini app,
3. `fallback` của host.

Cái đầu tiên cho ra một entry sẽ được dùng; nếu không cái nào cho, promise bị reject với `MicroError` (xem [Lỗi](/stack/micro/errors)). `onError` luôn được gọi.

## Đổi phiên bản

`host.update(name, manifest)` trỏ một mini app sang phiên bản khác; lần `load` hoặc `mount` sau tải nó. Giữ mỗi phiên bản một thư mục trên CDN (`/news/1.4.0/`) để các host còn ở phiên bản cũ vẫn chạy. Code của phiên bản cũ ở lại trong bộ nhớ đến khi trang tải lại (xem [Giới hạn](/stack/micro/limits)).

## Solid: `MiniApp` {#solid-miniapp}

`@tv-stack/micro/solid` render `component` của mini app ngay trong cây Solid của host, nên nó dùng chung owner, context và renderer của host:

```tsx
import { Errored, Loading } from "solid-js";
import { MiniApp } from "@tv-stack/micro/solid";

<Errored fallback={(err) => <p>{String(err())}</p>}>
  <Loading fallback={<p>Loading…</p>}>
    <MiniApp host={host} name={current()} props={{ city: "Hanoi" }} />
  </Loading>
</Errored>;
```

- `name` là reactive: đổi nó sẽ tải và hiện mini app kia.
- `props` được truyền nguyên cho component lúc nó được tạo: truyền getter hoặc signal trong đó cho các giá trị thay đổi.
- Việc tải là bất đồng bộ: `<Loading>` hiện fallback của nó đến khi code về. Lần tải lỗi mà không có entry dự phòng sẽ ném lỗi tới `<Errored>` gần nhất.
- Nó chạy với mọi renderer của Solid (DOM, hoặc renderer cho TV như `@solidtv/solid`) miễn là package renderer cũng là một singleton dùng chung: JSX của mini app phải được biên dịch cho renderer của host.

## Triển khai host

Build của host dùng [preset build](/stack/micro/build-preset) chỉ với `name`. Nó không có `remotes`: mọi mini app đến từ `register` hoặc `apps` lúc chạy. Vì mini app được tải từ origin khác, hãy phục vụ chúng với CORS cho origin của host (xem [Mini app](/stack/micro/mini-app#deploying)).
