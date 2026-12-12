---
title: Request
description: fetchApi, config của một request, các option, và cách timeout và huỷ request hoạt động.
order: 2
---

`fetchApi(config, options?)` gửi một request bằng `fetch` toàn cục và resolve với body, mặc định đọc dưới dạng JSON.

```ts
import { fetchApi } from "@js-stack/api";

const users = await fetchApi<User[]>({
  baseUrl: "https://api.example.com",
  path: "/users",
  params: { page: 2, tag: ["new", "tv"] },
  timeout: 5000,
});
// GET https://api.example.com/users?page=2&tag=new&tag=tv
```

Một body JSON, và một form:

```ts
await fetchApi({
  url: "/api/users",
  method: "POST",
  body: { name: "An" }, // gửi dạng JSON
});

const form = new FormData();
form.append("avatar", file);
await fetchApi({ url: "/api/avatar", method: "PUT", body: form });
```

## Config {#config}

`ApiConfig`, tham số đầu tiên:

| Trường | Là gì |
| --- | --- |
| `url` | URL đầy đủ, tuyệt đối hoặc tương đối với trang. Khi có nó, `baseUrl` và `path` không được dùng. |
| `baseUrl` | Phần đầu của URL. Ghi đè `baseUrl` của client. |
| `path` | Đường dẫn sau `baseUrl`; giữa hai phần luôn có đúng một dấu `/`. Một URL tuyệt đối ở đây được dùng nguyên. |
| `method` | Phương thức HTTP. Mặc định `GET`. |
| `params` | Query string: giá trị được encode, `null` và `undefined` bị bỏ, mảng thì lặp lại tên. Nối sau dấu `?` nếu URL đã có. |
| `body` | Object thường, mảng, số, boolean và `null` gửi dạng JSON, kèm `Content-Type: application/json` nếu bạn chưa đặt. Chuỗi, `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer` và stream được gửi nguyên. |
| `headers` | Header của request này, đè lên header của client. |
| `timeout` | Số mili giây trước khi request bị huỷ (kind `timeout`). Đè lên của client; `0` là tắt. |
| `responseType` | `json` (mặc định), `text`, `blob` hoặc `raw` (chính `Response`, không đọc body). |
| `auth` | `false` gửi request mà không dùng auth của client. |

Với `responseType: "json"`, body rỗng (ví dụ 204) resolve `undefined`.

`buildUrl(config, baseUrl?)` cho ra URL mà một config trỏ tới, kèm query string.

## Option {#options}

`ApiOptions`: tham số thứ hai của `fetchApi`, các option của `createApiClient`, và tham số thứ hai khi gọi một client.

| Option | Là gì |
| --- | --- |
| `baseUrl` | Phần đầu của mọi URL mà config không có `url` và không có `baseUrl`. |
| `fetch` | Hàm `fetch` để dùng. Mặc định: `fetch` toàn cục. Được gọi không kèm `this`, nên method của object khác cần `.bind`. |
| `timeout` | Số mili giây trước khi request hết giờ. Mặc định `30000`; `0` là không bao giờ. |
| `headers` | Header của mọi request, hoặc một hàm trả về chúng cho từng request. |
| `auth` | Auth cho mọi request mà config không ghi `auth: false` (xem [Auth](/api/auth)). |
| `onError` | Được gọi với mọi lỗi trước khi request reject bằng lỗi đó. Không gọi với kind `abort`. |
| `signal` | Một `AbortSignal` để huỷ request (kind `abort`). |

## Timeout và huỷ request {#timeouts}

Timeout bao cả request: chờ response và đọc body (với `raw`, chỉ tới khi response về). `signal` của bạn và timeout cùng huỷ một request; timer và listener trên signal được gỡ khi request kết thúc, dù kết quả thế nào.

```ts
const controller = new AbortController();
const { signal } = controller;
const search = fetchApi(
  { url: "/api/search", params: { q } },
  { signal },
);
// Người dùng gõ tiếp:
controller.abort(); // search reject với kind "abort"
```

Một signal đã bị huỷ từ trước thì reject ngay, và `fetch` không được gọi.

<ol class="steps">
<li><div class="box"><b>Bắt đầu</b><span>Mỗi request một <code>AbortController</code>; một timer cho timeout; một listener trên signal của bạn.</span></div></li>
<li><div class="box"><b>Gửi</b><span><code>fetch(url, { method, headers, body, signal })</code> với signal của controller.</span></div></li>
<li><div class="box"><b>Đọc</b><span>Body dạng JSON, text hoặc blob; status ngoài 200-299 thì đọc body lỗi.</span></div></li>
<li><div class="box"><b>Kết thúc</b><span>Resolve, hoặc reject với một <code>ApiError</code>; xoá timer và gỡ listener.</span></div></li>
</ol>
