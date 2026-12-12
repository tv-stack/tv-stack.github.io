---
title: Shell
description: Thêm cập nhật nóng vào shell (host của micro), báo sẵn sàng, áp dụng phiên bản đã tải, và mọi tuỳ chọn của createHotUpdate.
order: 2
---

```ts
import { createMicroHost } from "@tv-stack/micro";
import { createHotUpdate, webCrypto } from "@tv-stack/hot-update";
import { jsCrypto } from "@tv-stack/hot-update/js-crypto";

const updates = createHotUpdate({
  app: "news", // the mini app's federation name
  url: "https://cdn.example.com/news/", // its release folder on the CDN
  channel: "production",
  builtin: "./builtin/news/", // its built-in copy in the store package
  publicKeys: { "2026-01": { kty: "EC", crv: "P-256", x: "…", y: "…" } },
  shellVersion: "1.4.0", // this store package's version
  shared: () => host.shared(), // the shell's shared singletons, for the compat check
  crypto: webCrypto() || jsCrypto, // only if some of your engines lack crypto.subtle
  onStatus: (status) => console.log("update:", status.state),
});

const host = createMicroHost({
  // The manifest URL is chosen by hot-update: any placeholder works here.
  apps: [{ name: "news", manifest: "hot-update:news" }],
  plugins: [updates.plugin],
});

const news = await host.mount("news", document.getElementById("slot"), {
  // The mini app calls this once it works (its first screen is drawn, its data loaded).
  onReady: () => updates.markReady(),
});
```

## Báo sẵn sàng

`markReady()` là lời khẳng định của ứng dụng rằng phiên bản này chạy tốt: gọi nó khi mini app đã vẽ màn hình thật đầu tiên, từ shell (sau `mount` và lần render đầu) hoặc từ mini app qua một prop như trên. Phiên bản không bao giờ gọi nó sẽ bị [quay lại](/stack/hot-update/launch).

## Áp dụng ngay phiên bản đã tải

Phiên bản đã tải chạy từ lần mở sau. Thay vào đó, áp dụng nó vào lúc thích hợp:

```ts
if (updates.status().state === "ready" && userIsOnTheHomeScreen) {
  await updates.applyNow(); // reloads
}
```

## `createHotUpdate(options)` {#options}

| Tuỳ chọn | Kiểu | Tác dụng |
| --- | --- | --- |
| `app` | `string` | Tên federation của mini app, như đã đăng ký trong host. Bắt buộc. |
| `url` | `string` | Thư mục phát hành của nó trên CDN: `<url><channel>.json` và `<url>files/…`. Bắt buộc. |
| `builtin` | `string` | Thư mục bản có sẵn trong gói trên store (tương đối với trang hoặc tuyệt đối): `<builtin>builtin.json` và `<builtin>files/…`. Bắt buộc. |
| `publicKeys` | `Record<string, PublicKeyJwk>` | Các khoá có thể dùng để ký bản phát hành, theo id khoá. Hai khoá trong lúc [xoay vòng khoá](/stack/hot-update/keys#rotation). Bắt buộc. |
| `shellVersion` | `string` | Phiên bản của gói trên store này, so với `minShell` của bản phát hành (semver). Bắt buộc. |
| `channel` | `string` | Kênh theo dõi. Mặc định `"production"`. |
| `shared` | record hoặc `() => record` | Các dependency dùng chung của shell (`() => host.shared()`), cho kiểm tra tương thích. Mặc định: không có (chỉ kiểm tra `minShell`). |
| `deviceId` | `string` hoặc `() => string \| Promise` | Id mà việc triển khai theo tỷ lệ dùng để băm. Mặc định: một id ngẫu nhiên tạo một lần rồi lưu lại. |
| `readyTimeout` | `number` | Số mili giây một phiên bản đã lưu có để gọi `markReady()`; nếu không, lần mở sau quay lại. Mặc định `30000`; `0` tắt bộ đếm giờ. |
| `maxFailedStarts` | `number` | Số lần mở liên tiếp không có `markReady()` sau đó phiên bản đã lưu bị quay lại. Mặc định `2`. |
| `checkOnStart` | `boolean \| number` | Kiểm tra cập nhật ngay sau `start()` (`true`), sau ngần ấy mili giây, hoặc chỉ khi bạn gọi `check()` (`false`). Mặc định `true`. |
| `crypto` | `HotCrypto` | Kiểm tra SHA-256 và chữ ký. Mặc định `webCrypto()` (`crypto.subtle` của engine); `jsCrypto` từ `@tv-stack/hot-update/js-crypto` khi không có nó. |
| `store` | `HotStore` | Nơi giữ các phiên bản. Mặc định `indexedDbStore()` (database `tv-stack-hot-update`). |
| `read` | `(url) => Promise<Uint8Array>` | Đọc một URL. Mặc định `readUrl`: `fetch` (`cache: "no-store"`), hoặc `XMLHttpRequest` cho URL `file:` (ứng dụng đóng gói). |
| `verifyOnLaunch` | `boolean` | Băm lại mọi file đã lưu ở mỗi lần mở trước khi chạy (bắt được kho lưu bị hỏng). Mặc định `true`. |
| `reload` | `() => void` | Cách `applyNow()` khởi động lại ứng dụng. Mặc định `location.reload()`. |
| `onStatus` | `(status: HotUpdateStatus) => void` | Được gọi ở mỗi lần đổi trạng thái (xem [Trạng thái và lỗi](/stack/hot-update/statuses)). |
| `moduleEnv` | `ModuleEnv` | Cách tạo module từ các byte đã kiểm tra. Mặc định URL `blob:` và `import()`. Dùng cho test. |

## Object `HotUpdate`

| Thành phần | Tác dụng |
| --- | --- |
| `plugin` | Plugin cho host của micro. Truyền nó trong `plugins`. |
| `start()` | Chọn phiên bản cho lần mở này và bắt đầu kiểm tra cập nhật. Chạy một lần (plugin gọi nó khi mini app tải lần đầu); resolve với `Launch`. |
| `check()` | Tải manifest của kênh, kiểm tra nó, tải về phiên bản mới. Resolve với trạng thái kết quả. Mỗi lúc chỉ một lần kiểm tra chạy. |
| `markReady()` | Phiên bản đang chạy tốt: nó trở thành phiên bản tốt gần nhất, số lần mở lỗi được đặt lại, và các phiên bản và file không còn gì trỏ tới bị xoá. |
| `applyNow()` | Khi có phiên bản đã tải đang chờ, tải lại ứng dụng (nó chạy ngay) và resolve `true`; nếu không resolve `false`. |
| `status()` | `HotUpdateStatus` hiện tại. |
| `launch()` | Cái gì chạy trong lần mở này: `{ version, source: "builtin" \| "stored", rolledBack?: { from, to, reason }, applied? }`. |

## Chọn kênh

Mỗi thiết bị theo một kênh (tuỳ chọn `channel`): để ứng dụng của bạn chọn nó, từ màn hình cài đặt hoặc từ danh sách id thiết bị beta. Xem [Kênh, tỷ lệ triển khai và công tắc ngắt](/stack/hot-update/channels).
