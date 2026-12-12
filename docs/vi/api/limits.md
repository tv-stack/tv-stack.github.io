---
title: Giới hạn
description: Những gì package chưa làm hôm nay.
order: 8
---

- Không thử lại request, trừ lần thử lại sau refresh: dùng `retry` của thư viện query, hoặc bọc client lại.
- Không có tiến độ upload hay download: `fetch` không có. Dùng `responseType: "raw"` để tự đọc body dạng stream.
- Body `ReadableStream` không gửi được hai lần, nên request có body như vậy không thử lại được sau refresh.
- Với `responseType: "raw"`, timeout và signal thôi có tác dụng khi response đã về.
- Kiểu `body` của `ApiError` (`ApiError<B>`) không được kiểm tra lúc chạy.
- `@tanstack/solid-query` 6 hôm nay vẫn là bản release candidate; khoảng phiên bản peer đi theo nó.
