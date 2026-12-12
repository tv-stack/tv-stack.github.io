---
title: Lỗi
description: MicroError và các code của nó, và cách bản dự phòng và onError xử lý chúng.
order: 7
---

Mọi lỗi là một `MicroError` với:

- `code`: một trong các code bên dưới,
- `app`: tên của mini app,
- `cause`: lỗi gốc, nếu có.

Thông báo lỗi nêu tên mini app (`Mini app "news" ...`) và nói cần làm gì khi có việc cần làm.

## Các code

| `code` | Khi nào |
| --- | --- |
| `NOT_REGISTERED` | `load`, `mount` hoặc `update` nêu tên một mini app chưa từng được đăng ký. |
| `LOAD_FAILED` | Manifest, remote entry hoặc module được expose không tải được (mạng, 404, lỗi ném ra khi module chạy). |
| `INCOMPATIBLE` | Kiểm tra tương thích đã từ chối nó: một `MicroCompatError`, có `issues` (xem [Quy tắc tương thích](/stack/micro/compat)). |
| `INVALID_ENTRY` | Module được expose không phải entry của mini app (không có `mount` lẫn `component`), hoặc lời gọi cần phần mà nó thiếu. |
| `MOUNT_FAILED` | `mount` của entry ném lỗi hoặc reject. |
| `NO_FEDERATION` | Không có instance federation nào để tải qua. |

## Xử lý lỗi

```ts
const host = createMicroHost({
  apps: [{ name: "news", manifest, fallback: newsFallback }],
  // For every mini app without a fallback of its own.
  fallback: (error) =>
    error.code === "INCOMPATIBLE" ? updateTheAppScreen : undefined,
  // Every error, also the ones a fallback then covers.
  onError: (error) => report(error.code, error.app, error.message),
});

try {
  await host.mount("news", slot);
} catch (error) {
  // No plugin, no fallback gave an entry: a MicroError.
}
```

Thứ tự sau một lần tải lỗi: `loadAppError` của từng plugin, rồi `fallback` của mini app, rồi `fallback` của host. Một fallback trả về một entry (`mount` và/hoặc `component`), hoặc `undefined` để giữ lỗi. Lần tải lỗi không được cache: lần `load` hoặc `mount` sau sẽ thử lại.

Với `MiniApp`, lỗi không có bản dự phòng nào che được ném tới `<Errored>` gần nhất.

Khi dùng `@tv-stack/hot-update`, nó có lớp lỗi riêng cho phần cập nhật: xem [Trạng thái và lỗi](/stack/hot-update/statuses).
