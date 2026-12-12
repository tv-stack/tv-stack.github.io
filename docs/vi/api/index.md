---
title: "@js-stack/api"
description: Một HTTP client nhỏ trên fetch cho mọi dự án JavaScript, có timeout, huỷ request, một kiểu lỗi duy nhất, auth tuỳ chọn và hook cho framework tuỳ chọn.
order: 3
nav: "@js-stack/api"
source: https://github.com/tv-stack/stack
---

`@js-stack/api` gửi request HTTP bằng `fetch`. Nó chạy trong mọi dự án JavaScript: trình duyệt (kể cả engine TV từ Chromium 68), Node 18 trở lên, Deno, Bun và web worker. Nó không cần framework nào và không có dependency.

## Nó cho bạn những gì

- **Một object config cho mỗi request**: `url` hoặc `baseUrl` và `path`, `method`, `params`, `body`, `headers`, `timeout`, `responseType`. Xem [Request](/api/requests).
- **Timeout và huỷ request**: request nào cũng có timeout, và một `AbortSignal` bạn truyền vào sẽ huỷ nó. Timer và listener được dọn trên mọi nhánh. Xem [Timeout và huỷ request](/api/requests#timeouts).
- **Một kiểu lỗi**: mọi lỗi đều reject bằng một `ApiError` có `kind` là `timeout`, `network`, `http`, `abort` hoặc `parse`. Xem [Lỗi](/api/errors).
- **Client**: `createApiClient` giữ base URL, header, timeout, auth và hook lỗi cho nhiều request; có thể truyền `fetch` của riêng bạn. Xem [Client](/api/clients).
- **Auth, tuỳ chọn** (`@js-stack/api/auth`): token trong header, và khi gặp 401 thì chỉ một lần refresh dùng chung cho mọi request bị lỗi, rồi mỗi request thử lại một lần. Xem [Auth](/api/auth).
- **Hook cho framework, tuỳ chọn**: `@js-stack/api/solid` có `useFetchData` và `useMutateData` trên `@tanstack/solid-query`. Xem [Solid](/api/solid).

## Bằng JavaScript thuần

```js
import { createApiClient, isApiError } from "@js-stack/api";

const api = createApiClient({
  baseUrl: "https://api.example.com/v1",
  timeout: 10000,
});

try {
  const user = await api({ path: "/users/42" });
  console.log(user.name);
} catch (error) {
  if (isApiError(error, "http")) console.log(error.status, error.body);
  else throw error;
}
```

## Bằng TypeScript

Dữ liệu trả về và body của response lỗi đều có thể có kiểu:

```ts
import { fetchApi, isApiError } from "@js-stack/api";

interface User {
  id: number;
  name: string;
}

try {
  const users = await fetchApi<User[]>({
    url: "https://api.example.com/users",
    params: { page: 2 },
  });
} catch (error) {
  if (isApiError<{ message: string }>(error, "http")) {
    console.log(error.body?.message);
  }
}
```

## Cài đặt {#install}

```bash
pnpm add @js-stack/api
```

Phần lõi và `@js-stack/api/auth` chỉ cần vậy. Để dùng hook Solid, cài thêm:

```bash
pnpm add solid-js @solidjs/web @tanstack/solid-query@^6.0.0-rc.6
```

`solid-js` và `@tanstack/solid-query` là peer dependency tuỳ chọn: cài package không bao giờ kéo chúng vào.

## Entry point và kích thước

Mỗi phần tuỳ chọn là một subpath riêng, nên ứng dụng chỉ trả cho phần nó import:

| Import | Có gì | Kích thước (min+gzip) |
| --- | --- | --- |
| `@js-stack/api` | `fetchApi`, `createApiClient`, `ApiError` | khoảng 1.7 KB |
| `@js-stack/api/auth` | `createAuth` | thêm khoảng 0.5 KB |
| `@js-stack/api/solid` | `useFetchData`, `useMutateData` | thêm khoảng 0.3 KB, chưa tính solid-query |

`pnpm size` trong repository stack đo các con số này.
