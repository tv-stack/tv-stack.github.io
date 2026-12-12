---
title: Auth
description: createAuth gửi token kèm mỗi request và, khi gặp 401, refresh một lần cho mọi request bị lỗi, rồi thử lại mỗi request một lần.
order: 5
---

`createAuth(options)` từ `@js-stack/api/auth` tạo `auth` cho một client. Ứng dụng của bạn giữ token ở đâu tuỳ ý (bộ nhớ, `localStorage`, kho an toàn); auth chỉ hỏi lấy chúng.

```ts
import { createApiClient } from "@js-stack/api";
import { createAuth } from "@js-stack/api/auth";

const auth = createAuth({
  getToken: () => localStorage.getItem("token"),
  refreshToken: async () => {
    const res = await api<{ token: string }>({
      path: "/auth/refresh",
      method: "POST",
      body: { refresh: localStorage.getItem("refresh") },
      auth: false, // chính request refresh: không dùng auth
    });
    localStorage.setItem("token", res.token);
  },
  onAuthError: () => logout(),
});

export const api = createApiClient({
  baseUrl: "https://api.example.com",
  auth,
});
```

## Chuyện gì xảy ra khi gặp 401 {#refresh}

<ol class="steps">
<li><div class="box"><b>Gửi</b><span>Mỗi request đọc <code>getToken()</code> và gửi <code>Authorization: Bearer &lt;token&gt;</code> (không có header khi không có token).</span></div></li>
<li><div class="box"><b>Một lần refresh</b><span>Request nào gặp 401 thì xin refresh. Trong lúc một lần refresh đang chạy, mọi 401 khác chờ đúng lần đó: <code>refreshToken</code> chỉ được gọi một lần, dù bao nhiêu request lỗi cùng lúc.</span></div></li>
<li><div class="box"><b>Thử lại một lần</b><span>Khi refresh thành công, mỗi request đang chờ được gửi lại với token mới, một lần. Một 401 thứ hai sẽ reject.</span></div></li>
<li><div class="box"><b>Hoặc đăng xuất</b><span>Khi refresh thất bại (reject, hoặc resolve <code>false</code>), <code>onAuthError</code> được gọi một lần và mọi request đang chờ reject với <code>ApiError</code> 401 của nó.</span></div></li>
</ol>

Thêm hai quy tắc để bớt số request:

- Request bắt đầu khi đang có một lần refresh thì chờ nó xong, rồi mới gửi với token mới.
- Một 401 về sau khi request khác đã refresh xong token thì được gửi lại với token mới, không refresh thêm.

## Request refresh {#refresh-request}

Request refresh không được chờ chính nó. Hãy gửi nó với `auth: false`, hoặc qua một client không có auth. Request mà `refreshToken` bắt đầu một cách đồng bộ (trước `await` đầu tiên) được nhận ra và không bao giờ gây thêm refresh, còn request bắt đầu sau đó thì không.

## Option {#options}

| Option | Là gì |
| --- | --- |
| `getToken` | Trả về token hiện tại (hoặc một promise của nó). `null`, `undefined` hoặc `""`: không có header. |
| `refreshToken` | Lấy token mới và lưu vào chỗ `getToken` đọc. Reject hoặc resolve `false` khi thất bại. |
| `onAuthError` | Được gọi một lần cho mỗi lần refresh thất bại, kèm lỗi: đăng xuất người dùng ở đây. |
| `scheme` | Từ đứng trước token. Mặc định `Bearer`; `""` chỉ gửi token. |
| `header` | Header. Mặc định `Authorization`. |
| `headers` | `(token) => headers`, cho mọi scheme khác. Thay cho `scheme` và `header`. |
| `isAuthError` | Lỗi nào nghĩa là token không hợp lệ. Mặc định: kind `http` với status 401. |

Không có `refreshToken` thì một 401 gọi `onAuthError` rồi reject.

Object này còn có `refresh()`, refresh ngay (hoặc nhập vào lần refresh đang chạy) và resolve `true` hoặc `false`.

## Scheme khác {#schemes}

```ts
// Authorization: Token abc
createAuth({ getToken, scheme: "Token" });

// X-Auth: abc
createAuth({ getToken, scheme: "", header: "X-Auth" });

// Header bất kỳ
createAuth({
  getToken,
  headers: (token) => ({ "X-Api-Key": token, "X-Device": id }),
});

// Server trả 419 khi phiên hết hạn
const isAuthError = (e: ApiError) => e.status === 419;
createAuth({ getToken, refreshToken, isAuthError });
```

## Auth của riêng bạn {#custom}

Object nào có method `run(send)` cũng làm được `auth` của client (kiểu `ApiAuth`): `run` gọi `send(headers)` để gửi request với các header đó, và có thể gọi lại lần nữa.

```ts
const signed: ApiAuth = {
  run: (send) => send({ "X-Signature": sign(Date.now()) }),
};
const api = createApiClient({ auth: signed });
```
