---
title: Hook của plugin
description: MicroPlugin là một plugin của runtime federation có thêm ba hook của host quanh toàn bộ việc tải một mini app.
order: 5
---

`MicroPlugin` là một plugin của runtime federation có thêm ba hook. Truyền plugin trong `plugins` hoặc bằng `host.use(plugin)`:

```ts
const logger: MicroPlugin = {
  name: "logger",
  // Host hooks: around a whole mini app load.
  beforeLoadApp(args) {
    console.log("loading", args.name, "from", args.manifest);
  },
  afterLoadApp({ name, entry }) {
    console.log("loaded", name, entry.meta?.version);
  },
  loadAppError({ name, error }) {
    console.warn(name, error.code);
  },
  // Any federation runtime hook, registered on the instance as it is.
  fetch(url) {
    console.log("fetch", url);
  },
};
```

## Hook của host

| Hook | Chạy khi | Có thể trả về |
| --- | --- | --- |
| `beforeLoadApp` | trước mỗi lần tải một mini app (`{ name, manifest, expose }`) | các tham số với `manifest` khác: phiên bản đó được tải (remote được đăng ký lại). |
| `afterLoadApp` | sau khi tải, với `entry` | không gì cả |
| `loadAppError` | sau một lần tải lỗi hoặc bị từ chối, với `MicroError`, trước các bản dự phòng | một entry để dùng thay (một bản build cũ được giữ lại). Plugin đầu tiên trả về một entry sẽ thắng. |

Các hook cấp host có tên mà runtime federation không dùng, nên một object có thể mang cả hai loại.

## Hook của runtime federation

Mọi hook của `@module-federation/runtime` đều chạy, được chuyển nguyên vẹn; xem tài liệu plugin của nó để có danh sách đầy đủ và tham số. Những hook hữu ích nhất ở đây:

| Hook | Chạy khi | Dùng để |
| --- | --- | --- |
| `beforeRequest` | trước khi id module của remote được phân giải | đổi id hoặc remote |
| `fetch` | khi tải manifest (mọi lần fetch của runtime) | trả về một `Response` từ cache cục bộ; kiểm tra manifest trước khi dùng |
| `loadRemoteSnapshot` | sau khi manifest được phân tích | đọc hoặc sửa manifest (kiểm tra tương thích chạy ở đây) |
| `loadEntry` | trước khi tải remote entry | tự trả về container (từ cache, từ một blob đã kiểm tra) |
| `createScript` | chỉ với remote entry dạng classic script | thêm thuộc tính (`integrity`, `crossorigin`), thay phần tử |
| `errorLoadRemote` | khi một remote lỗi bên trong runtime | trả về một module để phục hồi (phiên bản cũ hơn) |
| `afterLoadEntry`, `afterLoadRemote` | sau entry, sau module | ghi nhận thành công, thời gian |

## Thứ tự của một lần tải

<ol class="steps">
<li><div class="box"><b><code>beforeLoadApp</code></b><span>có thể đổi manifest; remote được đăng ký (lại)</span></div></li>
<li><div class="box"><b><code>beforeRequest</code></b><span>id module của remote được phân giải</span></div></li>
<li><div class="box"><b><code>fetch</code></b><span>manifest</span></div></li>
<li><div class="box"><b><code>loadRemoteSnapshot</code></b><span>kiểm tra tương thích</span></div></li>
<li><div class="box"><b><code>loadEntry</code></b><span>rồi <code>import()</code> của entry</span></div></li>
<li><div class="box"><b><code>onLoad</code>, <code>afterLoadApp</code></b><span>entry đã sẵn sàng</span></div></li>
</ol>

Khi lỗi: `errorLoadRemote` (bên trong runtime) → `loadAppError` → `fallback` của mini app → `fallback` của host.

Runtime ném lại lỗi của hook với thông báo có tiền tố; host trả lại `MicroError` có kiểu (nên `INCOMPATIBLE` từ kiểm tra tương thích vẫn là `INCOMPATIBLE`).

## Hook không thấy được gì {#what-hooks-cannot-see}

Với build của Vite, remote entry là ES module. Runtime tải chúng bằng `import()`, nên `createScript` không bao giờ chạy cho chúng, và các chunk khác của mini app được chính bộ nạp module của trình duyệt import, không qua hook federation nào. Một plugin thấy và thay được manifest (`fetch`) và entry (`loadEntry`), không thấy từng chunk.

[`@tv-stack/hot-update`](/stack/hot-update/) được xây trên các hook này: `beforeLoadApp` chọn phiên bản đã lưu hoặc bản có sẵn, `fetch` phục vụ manifest của mini app từ các byte cục bộ đã kiểm tra, `loadEntry` import remote entry từ đó, còn `createScript` và `createLink` từ chối file của bản phát hành bị yêu cầu theo URL. Dù vậy nó vẫn kiểm tra mọi chunk bằng cách tải tất cả từ các URL `blob:` đã kiểm tra: xem [Cách mọi chunk được kiểm tra](/stack/hot-update/verification).
