---
title: Lỗi
description: ApiError, năm kind và các trường của nó, và cách rẽ nhánh theo chúng.
order: 4
---

Mọi request thất bại đều reject bằng một `ApiError`.

## Kind {#kinds}

| `kind` | Khi nào |
| --- | --- |
| `timeout` | Không có response đầy đủ trong thời gian timeout. Request đã bị huỷ. |
| `network` | `fetch` thất bại: mất kết nối, DNS, CORS, hoặc kết nối đứt khi đang đọc body. |
| `http` | Status nằm ngoài 200-299. `status` và `body` cho biết server trả lời gì. |
| `abort` | `signal` của người gọi đã huỷ request. |
| `parse` | `responseType` là `json` mà body không phải JSON hợp lệ. `body` giữ phần text. |

Kind của một lần huỷ dựa vào lý do request bị huỷ (timeout của nó hay signal của bạn), không dựa vào lỗi mà `fetch` ném ra, nên ở runtime nào cũng như nhau.

## Các trường {#fields}

| Trường | Là gì |
| --- | --- |
| `kind` | Một trong các kind ở trên. |
| `status` | Status HTTP, khi có response (`http`, `parse`). |
| `body` | Body của response: JSON đã parse khi response báo là JSON, nếu không thì text. |
| `response` | `Response`, khi có. Body của nó đã được đọc. |
| `method` | Phương thức của request. |
| `url` | URL của request, kèm query string. |
| `cause` | Lỗi gốc (từ `fetch` hoặc `JSON.parse`), khi có. |
| `message` | Một câu nêu tên request, ví dụ `Request GET /users/9 failed with HTTP 404.` |

## Rẽ nhánh theo lỗi {#branching}

`isApiError(error, kind?)` kiểm tra một lỗi, theo kind nếu có truyền. Cả nó và `ApiError` đều nhận một kiểu cho body (`ApiError<{ message: string }>`); không có gì kiểm tra kiểu đó lúc chạy.

```ts
import { isApiError } from "@js-stack/api";

try {
  await api({ path: "/orders", method: "POST", body: order });
} catch (error) {
  if (isApiError<{ message: string }>(error, "http")) {
    const text = error.body?.message;
    show(error.status === 409 ? "Đã đặt rồi" : text);
  } else if (isApiError(error, "timeout")) {
    show("Server đang chậm, hãy thử lại.");
  } else {
    throw error;
  }
}
```
