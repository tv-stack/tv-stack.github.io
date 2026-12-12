---
title: Client
description: createApiClient giữ base URL, header, timeout, auth và hook lỗi cho nhiều request.
order: 3
---

Client là `fetchApi` với các option áp cho mọi lần gọi. Option của chính lần gọi đè lên chúng; `headers` của hai bên được gộp, của lần gọi thắng.

```ts
import { createApiClient } from "@js-stack/api";

export const api = createApiClient({
  baseUrl: "https://api.example.com/v1",
  timeout: 10000,
  headers: () => ({ "Accept-Language": currentLanguage() }),
  onError: (error) => log(error.kind, error.status, error.url),
});

const user = await api<User>({ path: "/users/42" });
const page = await api<User[]>(
  { path: "/users", params: { page: 2 } },
  { timeout: 3000 },
);
```

Các option là của [`fetchApi`](/api/requests#options). `headers` có thể là một hàm, được gọi cho từng request, cho các giá trị thay đổi (ngôn ngữ, id thiết bị).

`fetchApi` là client không có option nào: dùng trực tiếp khi một request không cần chia sẻ gì.

## Fetch của riêng bạn {#fetch}

Truyền `fetch` để gửi qua thứ khác: một bản giả để test, fetch của nền tảng, một lớp bọc để ghi log.

```ts
const api = createApiClient({
  fetch: (url, init) => {
    console.log(init.method, url);
    return fetch(url, init);
  },
});
```

Nó được gọi như một hàm thường, không kèm `this`. Hãy bind method của object khác trước (`other.fetch.bind(other)`).

## onError {#on-error}

`onError` thấy mỗi lỗi một lần, trước khi request reject bằng lỗi đó: chỗ hợp để ghi log hoặc hiện thông báo. Nó không thấy:

- kind `abort`: người gọi cố ý huỷ;
- một 401 mà [auth](/api/auth) đã cứu bằng một lần refresh: chỉ kết quả cuối cùng được tính.
