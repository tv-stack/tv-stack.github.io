---
title: Bản phát hành và CLI
description: Build, ký, kiểm tra và phát hành bằng CLI hot-update, và thư mục phát hành chứa gì.
order: 4
---

## Một bản phát hành, từng bước

```bash
# Once: a key pair (keep the private key out of git; give it to CI as a secret).
pnpm exec hot-update keygen --out ~/keys --key-id 2026-01

# Each release, in CI: build the mini app, then build, sign and publish it on a channel.
vite build
HOT_UPDATE_PRIVATE_KEY="$(cat ~/keys/2026-01.private.pem)" HOT_UPDATE_KEY_ID=2026-01 \
  pnpm exec hot-update build --dir dist --out release/news --version 1.5.0 --channel beta
pnpm exec hot-update verify --out release/news --channel beta --public-key ~/keys/2026-01.public.json
# Upload release/news/ to the CDN (keep the files already there).

# Later: promote to production for 10% of devices, then everyone.
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --rollout 10
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0
```

<ol class="steps">
<li><div class="box"><b><code>vite build</code></b><span>mini app, với <a href="/stack/hot-update/mini-app-build">thiết lập cho bản phát hành</a>.</span></div></li>
<li><div class="box"><b><code>hot-update build</code></b><span>băm mọi file, ghi lại các liên kết giữa chúng, ghi phiên bản và, với <code>--channel</code>, ký manifest của kênh đó.</span></div></li>
<li><div class="box"><b><code>hot-update verify</code></b><span>kiểm tra chữ ký của kênh và mọi file theo nó, bằng khoá công khai.</span></div></li>
<li><div class="box"><b>Tải lên</b><span>thư mục phát hành lên CDN, giữ lại các file đã có ở đó.</span></div></li>
<li><div class="box"><b><code>hot-update publish</code></b><span>trỏ một kênh tới một phiên bản đã build, với tỷ lệ triển khai hoặc công tắc ngắt, và ký nó.</span></div></li>
</ol>

## Bản có sẵn

**Bản có sẵn** cũng là một thư mục phát hành, phát hành trên kênh `builtin` và đi kèm gói trên store (ví dụ trong `public/builtin/news/` của Vite):

```bash
pnpm exec hot-update build --dir dist --out public/builtin/news --version 1.4.0 --channel builtin
```

Tuỳ chọn `builtin` của shell trỏ tới nó (`"./builtin/news/"`).

## CLI

```text
hot-update keygen  --out <dir> [--key-id <id>]
hot-update build   --dir <built mini app> --out <release folder> --version <v>
                   [--channel <name>] [--rollout <0-100>] [--kill-switch] [--min-shell <v>]
                   [--app <name>] [--key-id <id>] [--key-file <file>]
hot-update publish --out <release folder> --channel <name> --version <v>
                   [--rollout <0-100>] [--kill-switch] [--key-id <id>] [--key-file <file>]
hot-update verify  --out <release folder> --channel <name> --public-key <file>
hot-update csp     --cdn <origin> [--html <built index.html>]
```

| Lệnh | Tác dụng |
| --- | --- |
| `keygen` | Ghi một cặp khoá P-256: `<id>.private.pem` (mode 600) và `<id>.public.json`. Xem [Khoá](/stack/hot-update/keys). |
| `build` | Biến một mini app đã build thành một phiên bản trong thư mục phát hành; với `--channel`, ký luôn kênh đó. `--min-shell` đặt shell cũ nhất được chạy nó; `--app` mặc định là tên federation trong bản build. |
| `publish` | Ký manifest của kênh cho một phiên bản đã build, với `--rollout` và `--kill-switch` (xem [Kênh](/stack/hot-update/channels)). |
| `verify` | Kiểm tra chữ ký của một kênh và mọi file nó liệt kê, như thiết bị sẽ làm. |
| `csp` | In ra Content-Security-Policy mà gói trên store cần (xem [Nền tảng](/stack/hot-update/platforms)). |

Khoá bí mật lấy từ `HOT_UPDATE_PRIVATE_KEY` (nội dung PEM, hoặc base64 của nó), hoặc từ một file (`--key-file`, `HOT_UPDATE_PRIVATE_KEY_FILE`); id khoá từ `--key-id` hoặc `HOT_UPDATE_KEY_ID`.

## Thư mục phát hành

Tải nó lên nguyên vẹn; giữ các `files/` cũ, thiết bị có thể vẫn cần chúng.

```text
<out>/files/<sha256>.<ext>      every file by content: cache forever (immutable)
<out>/versions/<version>.json   each built version, unsigned (publish signs it for a channel)
<out>/<channel>.json            the signed channel manifests: short cache (no-cache)
```

Phục vụ nó với **CORS** (`Access-Control-Allow-Origin`) cho origin của shell. Trang `file://` và ứng dụng đóng gói gửi `Origin: null`; `*` là đơn giản nhất, các file là công khai.

## Từ script của bạn

Các hàm tương tự có trong `@tv-stack/hot-update/node`: `buildRelease`, `publishChannel`, `signPayload`, `generateKeys`, `writeKeys`, `loadPrivateKey`, `findLinks`, `contentSecurityPolicy`, `main`.

```js
import { buildRelease, loadPrivateKey, publishChannel } from "@tv-stack/hot-update/node";

const privateKey = loadPrivateKey("keys/2026-01.private.pem", {});
buildRelease({ dir: "dist", out: "release/news", version: "1.5.0" });
publishChannel({
  out: "release/news",
  channel: "production",
  version: "1.5.0",
  rollout: 10,
  privateKey,
  keyId: "2026-01",
});
```

Ví dụ trong repository phát hành các bản của nó theo cách này (`examples/host/scripts/release.mjs`).
