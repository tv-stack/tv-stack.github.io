---
title: Runtime
description: Package chạy ở đâu (trình duyệt, Node, Deno, Bun, worker, engine TV cũ) và framework khác gắn vào thế nào.
order: 7
---

## Mọi runtime JavaScript {#runtimes}

Phần lõi và `@js-stack/api/auth` chỉ dùng `fetch`, `AbortController`, `Response`, `setTimeout` và `encodeURIComponent`: trình duyệt, Node 18 trở lên, Deno, Bun và web worker đều có đủ. Bộ test chạy chúng trên `fetch` có sẵn của Node với một HTTP server thật, và trên một `fetch` giả.

## Engine TV cũ {#old-engines}

Các file đã build chạy được trên Chromium 68 (TV webOS và Tizen): bản build hạ cú pháp mới xuống, và code không gọi built-in nào mới hơn Chromium 68 (`pnpm legacy` kiểm tra cả hai). `fetch` với `AbortController` có từ Chromium 66.

`@tanstack/solid-query` và `@tanstack/query-core` của nó dùng cú pháp mới (`?.`, `??`): ứng dụng cho engine cũ build chúng với target của riêng mình ([preset TV](/micro/old-engines) của `@js-stack/micro/vite`, `preset: "tv"`, làm việc này).

## Framework khác {#frameworks}

Phần lõi không biết gì về framework nào. Một bản tích hợp gọi client với signal mà thư viện của nó cho, và đặt key cache bằng `apiQueryKey`, như `@js-stack/api/solid`. Khi chưa có bản tích hợp, có thể làm tay như vậy với bất kỳ thư viện query nào mà hàm query nhận được một signal:

```ts
const config = { path: `/users/${id}` };
const options = {
  queryKey: [config.path, { method: "GET" }],
  queryFn: ({ signal }) => api(config, { signal }),
};
```

Một bản tích hợp mới là một subpath mới cạnh `./solid`; phần lõi và `./auth` giữ nguyên.
