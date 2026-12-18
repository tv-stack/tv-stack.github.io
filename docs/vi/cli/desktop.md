---
title: Ứng dụng desktop
description: Cùng bản build web, thành ứng dụng desktop trên macOS, Windows và Linux, trong một cửa sổ Tauri 2, với tvs build và tvs run.
order: 1
---

Bản build web của một ứng dụng tv-stack cũng chạy được thành **ứng dụng desktop** trên macOS, Windows và Linux. `tvs` đặt nó vào một cửa sổ **Tauri 2**: engine web của hệ thống (WKWebView trên macOS, WebView2 trên Windows, WebKitGTK trên Linux) trong một lớp vỏ Rust nhỏ. Bạn không viết Rust: lớp vỏ chỉ mở cửa sổ, và các thiết lập của nó lấy từ `tvs.config.ts`.

```bash
pnpm add -D @tauri-apps/cli@^2
pnpm exec tvs init desktop     # tạo desktop/ cạnh src/
pnpm exec tvs doctor           # Rust, Tauri CLI, và những gì hệ điều hành này cần
pnpm exec tvs run desktop      # một cửa sổ trên dev server của web
pnpm exec tvs build desktop    # bản build release và các gói của hệ điều hành này, trong dist-tv/<nền tảng>/
```

## Dự án {#project}

Dự án Tauri nằm **cạnh `src/`**, giống [dự án NativeScript](/cli/#tvos) của Apple TV. `tvs init desktop` tạo nó trong thư mục `desktop.project` (mặc định `desktop`); lệnh cần có `tvs.config.ts` trước, và giữ nguyên các file đã có (`--force` ghi lại chúng).

```text
app/
  src/                 ứng dụng, dùng chung cho mọi nền tảng
  desktop/
    src-tauri/
      Cargo.toml       gói Rust (tauri 2), với các dòng plugin do tvs ghi
      build.rs
      src/lib.rs       ứng dụng: mở cửa sổ, với các plugin
      src/main.rs      hàm main tối giản: chạy ứng dụng của lib.rs
      src/plugins.rs   do tvs ghi từ plugins
      tauri.conf.json  do tvs ghi ở mỗi lần build và chạy desktop
      capabilities/tvs.json  quyền của các plugin, do tvs ghi
      icons/           tạo từ icon ở lần build đầu
  tvs.config.ts
```

- **`lib.rs`** mở cửa sổ mà `tauri.conf.json` mô tả, với các plugin của `plugins.rs`, và không làm gì khác; `main.rs` chạy nó. Bản thân ứng dụng là bản build web trong cửa sổ đó. [Ứng dụng điện thoại](/cli/mobile#project) dùng cùng mẫu này.
- **`tauri.conf.json`** được tạo từ `tvs.config.ts` ở mỗi lần `tvs build` và `tvs run` một nền tảng desktop: tên, phiên bản, identifier, cửa sổ (mở `web.entry`), `web.dir` làm các file cửa sổ nạp, địa chỉ dev server và các icon. Đừng sửa tay: hãy sửa `tvs.config.ts`, và đặt mọi thiết lập Tauri khác vào `desktop.tauri`. File vẫn nằm trên đĩa, nên `cargo` và trình soạn thảo vẫn chạy được.
- **Các icon** được tạo một lần bằng `tauri icon` từ `icon` của cấu hình (một PNG vuông, tối đa 1024 × 1024), hoặc từ một icon trơn thay thế, khi `src-tauri/icons/` chưa có. Xoá thư mục này để tạo lại.
- Commit `desktop/` cùng `Cargo.lock`. File `.gitignore` của nó bỏ qua đầu ra của Rust (`src-tauri/target/`, khoảng 1 GB sau một lần build).

## Cấu hình {#config}

```ts
// tvs.config.ts
import { defineConfig } from "@tv-stack/cli";

export default defineConfig({
  id: "com.example.news",
  name: "News",
  version: "1.0.0",
  icon: "tv/icon.png",
  web: { command: "vite build", dir: "dist" },
  desktop: {
    window: { width: 1280, height: 720, fullscreen: false },
    bundle: ["dmg", "nsis", "appimage", "deb"],
  },
});
```

| Tuỳ chọn `desktop`  | Mặc định                                 | Ý nghĩa                                                                                          |
| ------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `project`           | `"desktop"`                              | Thư mục của dự án Tauri, cạnh `src/`.                                                            |
| `identifier`        | `id`                                     | Bundle identifier: dạng reverse-DNS gồm chữ cái, chữ số, `-` và `.` (không có `_`), không kết thúc bằng `.app`. |
| `window.width`      | `1280`                                   | Chiều rộng cửa sổ, tính bằng pixel.                                                              |
| `window.height`     | `720`                                    | Chiều cao cửa sổ, tính bằng pixel.                                                               |
| `window.fullscreen` | `false`                                  | Mở cửa sổ toàn màn hình.                                                                         |
| `window.resizable`  | `true`                                   | Cho phép người dùng đổi kích thước cửa sổ.                                                       |
| `window.title`      | `name`                                   | Tiêu đề cửa sổ.                                                                                  |
| `bundle`            | theo hệ điều hành, xem [Các gói](#packages) | Các gói cần tạo: `app`, `dmg`, `msi`, `nsis`, `appimage`, `deb`, `rpm`.                       |
| `devCommand`        | `"vite --port 1420 --strictPort"`        | Dev server mà `tvs run` khởi động trong thư mục của cấu hình; `false` nếu bạn tự khởi động.      |
| `devUrl`            | `"http://localhost:1420"`                | Địa chỉ của dev server đó.                                                                       |
| `tauri`             | `{}`                                     | Thêm thiết lập cho `tauri.conf.json`, gộp đè lên các giá trị được tạo.                           |

Trong `desktop.tauri`, object được gộp theo từng khoá còn các giá trị khác thì thay thế: `{ bundle: { category: "Video" } }` thêm một trường, còn `app.windows` (một danh sách) thay cả cửa sổ được tạo.

## Chạy {#run}

`tvs run mac` (hoặc `windows`, `linux`, hoặc `desktop` cho hệ điều hành của máy này) chạy `tauri dev`. Tauri khởi động `desktop.devCommand` trong thư mục của ứng dụng, chờ `desktop.devUrl`, build lớp vỏ Rust ở chế độ debug ở lần đầu (khoảng nửa phút, sau đó vài giây) rồi mở cửa sổ trên dev server, nơi tự nạp lại sau mỗi thay đổi. Không có bước build web hay đóng gói trước.

## Build {#build}

`tvs build mac` (hoặc `windows`, `linux`, `desktop`):

<ol class="steps">
<li>chạy build web (<code>web.command</code>), trừ khi có <code>--skip-web</code>;</li>
<li>ghi <code>tauri.conf.json</code>, và tạo icon khi chưa có;</li>
<li>chạy <code>tauri build --bundles &lt;danh sách&gt;</code> trong <code>desktop/src-tauri</code>: một bản build release của lớp vỏ, chứa bản build web bên trong;</li>
<li>chép các gói sang <code>dist-tv/&lt;nền tảng&gt;/</code> (<code>outDir</code>).</li>
</ol>

`tvs build all` build Tizen, webOS và nền tảng desktop của máy này với một lần build web, khi ứng dụng có dự án Tauri; lệnh nêu tên các nền tảng nó bỏ qua và lý do.

### Các gói {#packages}

Mỗi hệ điều hành chỉ tạo gói của chính nó. `tvs build` lấy các gói trong `desktop.bundle` mà hệ điều hành của nó tạo được, và để các gói khác cho lần build trên hệ điều hành của chúng:

| Nền tảng  | Các gói có thể tạo                           | Mặc định           |
| --------- | -------------------------------------------- | ------------------ |
| `mac`     | `app` (một `.app`), `dmg`                    | `app`, `dmg`       |
| `windows` | `msi`, `nsis` (một file cài `.exe`)          | `nsis`             |
| `linux`   | `appimage`, `deb`, `rpm`                     | `deb`, `appimage`  |

Khi `desktop.bundle` không có gói nào của hệ điều hành này, `tvs` nói cần thêm gói nào.

### Không build chéo {#cross}

Tauri build cho hệ điều hành mà nó đang chạy, nên **mỗi nền tảng desktop chỉ build trên chính hệ điều hành của nó**. `tvs build windows` trên máy Mac dừng trước khi chạy bất cứ thứ gì và bảo hãy build trên Windows; lệnh cũng nêu lệnh dùng cho máy này (`tvs build mac`). Hãy build ba hệ điều hành trên ba máy, hoặc trên các CI runner của từng hệ điều hành.

## Công cụ {#tools}

`tvs doctor` kiểm tra những gì một bản build desktop cần trên hệ điều hành này, và nói cách cài phần còn thiếu. Các hệ điều hành khác hiện lý do chúng không build được ở đây.

| Hệ điều hành | `tvs doctor` kiểm tra                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Tất cả       | `rustc` và `cargo` (trên `PATH`, trong `RUSTC` và `CARGO`, hoặc trong `~/.cargo/bin`), và Tauri CLI.            |
| macOS        | Xcode Command Line Tools (`xcode-select -p`; cài bằng `xcode-select --install`).                                |
| Windows      | Bộ công cụ build C++ MSVC (tìm bằng `vswhere`) và runtime WebView2 (trong registry; Windows 11 có sẵn).          |
| Linux        | WebKitGTK 4.1 (`pkg-config --exists webkit2gtk-4.1`), kèm các gói cần cài trên Debian, Ubuntu và Fedora.         |

- Cài Rust bằng rustup, trình cài bộ công cụ Rust (trên Windows, chọn toolchain MSVC của nó), rồi mở một terminal mới.
- Tauri CLI là của chính ứng dụng: `node_modules/.bin/tauri`, từ `@tauri-apps/cli` 2 trong devDependencies. Khi ứng dụng không có, `tvs` dùng `tauri` trên `PATH`.
- Thư mục của `cargo` được đặt đầu tiên trên `PATH` mà Tauri CLI chạy cùng, nên Rust cài trong `~/.cargo/bin` vẫn chạy được kể cả khi `PATH` của terminal thiếu nó.

```text
$ tvs doctor
...
macOS desktop (mac): ready
  ok       rustc: /Users/me/.cargo/bin/rustc
  ok       cargo: /Users/me/.cargo/bin/cargo
  ok       tauri: /Users/me/app/node_modules/.bin/tauri
  ok       xcode-select: /usr/bin/xcode-select
Windows desktop (windows): not ready
  Windows apps build only on Windows: Tauri does not build for another OS. Run tvs build windows on Windows (or a CI runner of that OS); on this machine, tvs build mac.
Linux desktop (linux): not ready
  Linux apps build only on Linux: ...
```

## Plugin native {#plugins}

Các plugin của `@tv-stack/native` mà `plugins` trong `tvs.config.ts` liệt kê cũng được build vào ứng dụng desktop: `photos` lưu vào thư mục Pictures hoặc Movies của người dùng, `pick` mở hộp thoại mở file của hệ thống, còn `share` không có bảng chia sẻ trên desktop (`UNSUPPORTED`). `tvs` ghi các dòng của chúng vào `Cargo.toml`, `src/plugins.rs` và `capabilities/tvs.json` ở mỗi lần build và chạy desktop. Xem [Plugin native](/cli/mobile#plugins).

## Ký {#signing}

Việc ký và notarize dùng các biến môi trường riêng của Tauri (`APPLE_SIGNING_IDENTITY` và các biến khác trong tài liệu của nó); `tvs` không bao giờ hỏi, đọc hay lưu chúng. Không có chúng thì các gói không được ký: vẫn ổn trên máy của bạn, còn người dùng tải ứng dụng về sẽ thấy cảnh báo của hệ điều hành.

## Ví dụ {#example}

`examples/renderer-bench/desktop/` trong repository stack là renderer bench ở dạng ứng dụng desktop: `src/` không đổi của nó trong một cửa sổ Tauri mở màn hình chính của `@js-stack/renderer` (`tvstack.html`; phím Escape về trang chọn với các trang khác).

```bash
pnpm build
cd examples/renderer-bench
pnpm exec tvs run desktop
pnpm exec tvs build desktop
```

## Đã kiểm thử, và giới hạn {#limits}

- Unit test chạy mọi lệnh desktop với các công cụ được giả lập: `tauri.conf.json`, các gói của từng hệ điều hành, icon, `tauri dev`, `tvs init desktop`, và các bước kiểm tra của doctor trên macOS, Windows và Linux.
- Chạy tay trên máy Mac (Apple Silicon) với Rust 1.99 và `@tauri-apps/cli` 2.13.1: `tvs init desktop`, `tvs doctor`, `tvs build desktop` (một file `.dmg` của bench) và `tvs run desktop` (cửa sổ trên dev server của bench).
- Chưa kiểm thử trên máy Windows và Linux: các bản build đó mới chỉ được unit test với công cụ giả lập.
- Không build chéo, không tải lên store và không tự cập nhật. Không có `tvs install` cho desktop: hãy cài từ gói.
