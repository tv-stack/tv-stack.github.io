---
title: "@tv-stack/cli"
description: tvs, một CLI duy nhất để build, đóng gói, cài và chạy ứng dụng tv-stack trên Samsung Tizen, LG webOS, máy tính (macOS, Windows, Linux), điện thoại (Android, iOS) và, ở dạng thử nghiệm, Apple TV.
order: 6
nav: "@tv-stack/cli"
source: https://github.com/tv-stack/stack
---

`@tv-stack/cli` là `tvs`: một dòng lệnh cho cả quãng đường từ bản build web tới ứng dụng chạy trên TV. Nó chạy bước build web của ứng dụng (Vite), đóng gói cho **Samsung Tizen** (một file `.wgt` đã ký) và **LG webOS** (một file `.ipk`), cài và mở ứng dụng trên TV, liệt kê thiết bị mà từng SDK thấy, và kiểm tra các công cụ SDK. Cùng bản build web đó chạy thành **ứng dụng desktop** trên macOS, Windows và Linux, trong một cửa sổ Tauri 2 (xem [Ứng dụng desktop](/cli/desktop)), và thành **ứng dụng điện thoại** trên Android và iOS, trong một webview Tauri 2, với các plugin native tuỳ chọn (xem [Ứng dụng điện thoại](/cli/mobile)). **Apple TV** đang ở dạng thử nghiệm: tvOS không có WebView, nên ở đó `tvs` build và chạy dự án NativeScript của ứng dụng ([`@tv-stack/nativescript`](/nativescript/), từ cùng `src/`).

Nó là một **devDependency**. `tvs.config.ts` và lệnh `tvs` chạy trong Node; không phần nào của gói đi vào bundle của ứng dụng, và bước kiểm tra kích thước của stack sẽ báo lỗi nếu điều đó xảy ra.

## Nó cho bạn những gì

- **Một file cấu hình có kiểu**: `tvs.config.ts` với `defineConfig`: id, tên, phiên bản, icon của ứng dụng, bước build web, và một phần riêng cho mỗi nền tảng. `tvs` kiểm tra toàn bộ trước khi chạy bất cứ thứ gì, và liệt kê mọi lỗi cùng lúc.
- **Một bộ lệnh cho mọi nền tảng**: `tvs build`, `tvs install`, `tvs run`, `tvs devices`, `tvs doctor`, giống nhau cho Tizen, webOS, máy tính và điện thoại.
- **Bọc các SDK, không thay thế chúng**: `tvs` gọi Tizen CLI, `sdb`, webOS CLI, Tauri CLI và NativeScript CLI của dự án. Công cụ nào thiếu thì được nêu tên kèm cách cài; công cụ nào lỗi thì in phần cuối đầu ra của nó và, với các lỗi đã biết, cách xử lý.
- **Không có bí mật**: `tvs` không bao giờ hỏi, đọc hay lưu mật khẩu ký. Tizen ký bằng một certificate profile của Tizen Studio, profile tự giữ mật khẩu của nó.

## Cài đặt

```bash
pnpm add -D @tv-stack/cli
pnpm exec tvs init      # tạo tvs.config.ts
pnpm exec tvs doctor    # công cụ SDK nào đã có, và cách cài những cái còn thiếu
```

Node 22.12 trở lên. Chỉ cần cài SDK của các nền tảng bạn dùng (xem phần của từng nền tảng).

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
  tizen: { packageId: "AbCdE12345", profile: "my-tv" },
  webos: { packager: "auto" },
  tvos: { project: "nativescript" },
  desktop: { window: { width: 1280, height: 720 }, bundle: ["dmg", "nsis", "appimage", "deb"] },
});
```

`tvs init` tạo file này từ `package.json`, kèm một package id Tizen ngẫu nhiên mới. `defineConfig` chỉ gán kiểu cho object. File cấu hình TypeScript được Node 22.18 trở lên nạp trực tiếp; trên 22.13 đến 22.17 `tvs` tự bỏ phần kiểu; trên 22.12 hãy đặt tên file là `tvs.config.js`. Mọi lệnh đều nhận `--config <file>`.

| Tuỳ chọn      | Mặc định       | Ý nghĩa                                                                                          |
| ------------- | -------------- | ------------------------------------------------------------------------------------------------ |
| `id`          | bắt buộc       | Id ứng dụng, dạng reverse-DNS (`com.example.news`).                                              |
| `name`        | bắt buộc       | Tên TV hiển thị.                                                                                 |
| `version`     | bắt buộc       | `major.minor.patch`, chỉ gồm số.                                                                 |
| `description` |                | Mô tả ngắn (Tizen).                                                                              |
| `vendor`      |                | Đơn vị làm ứng dụng.                                                                             |
| `icon`        | ảnh tạm        | Một ảnh PNG vuông. Tizen hiển thị 117 × 117, webOS 80 × 80. Nếu không có, `tvs` tạo một icon trơn. |
| `web.command` | `"vite build"` | Lệnh build web, chạy trong thư mục của file cấu hình với `node_modules/.bin` trong `PATH`; `false` để bỏ qua. |
| `web.dir`     | `"dist"`       | Thư mục mà bước build web ghi ra.                                                                |
| `web.entry`   | `"index.html"` | Trang mà TV mở.                                                                                  |
| `outDir`      | `"dist-tv"`    | Nơi ghi các gói.                                                                                 |

Các phần `tizen`, `webos` và `tvos` nằm ở phần của từng nền tảng bên dưới; `desktop` nằm ở trang [Ứng dụng desktop](/cli/desktop#config); `mobile`, `android`, `ios` và `plugins` ở trang [Ứng dụng điện thoại](/cli/mobile#config).

## Các lệnh {#commands}

| Lệnh                     | Làm gì                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `tvs init`               | Tạo `tvs.config.ts`. `--id`, `--name`; `--force` để ghi đè.                                               |
| `tvs init desktop`       | Tạo dự án Tauri của ứng dụng desktop cạnh `src/`. `--force` để ghi lại các file của nó.                   |
| `tvs init mobile`        | Tạo dự án Tauri của ứng dụng điện thoại cạnh `src/` (cũng là `tvs init android`, `tvs init ios`). `--force` để ghi lại các file của nó. |
| `tvs build <nền tảng>`   | Chạy build web, rồi đóng gói. `tizen`, `webos`, `tvos`, `mac`, `windows`, `linux`, `desktop` (hệ điều hành của máy này), `android`, `ios`, hoặc `all` (Tizen, webOS và desktop của máy này khi ứng dụng có dự án Tauri; một lần build web; điện thoại được build riêng). |
| `tvs install <nền tảng>` | Cài gói mà `tvs build` đã tạo. `--device <tên>`.                                                          |
| `tvs run <nền tảng>`     | Build, cài và mở ứng dụng. `--device <tên>`, `--no-build`, `--skip-web`. Với nền tảng desktop hoặc điện thoại: ứng dụng trên dev server của web, trong một cửa sổ, trên emulator, simulator hoặc điện thoại đang cắm. |
| `tvs devices`            | Thiết bị mà từng SDK thấy: TV Tizen, thiết bị webOS, simulator Apple TV và iOS, điện thoại và thiết bị ảo Android, máy tính này. |
| `tvs doctor`             | Công cụ nào đã cài, thiếu hoặc hỏng, và cách cài những cái còn thiếu.                                     |

`tvs build` còn nhận `--skip-web` (đóng gói những gì đang có trong `web.dir`), `--profile <tên>` (Tizen) `--packager <auto|ares|builtin>` (webOS), và với điện thoại `--debug`, `--simulator` (iOS) và `--target <danh sách>`. Mã thoát là 0 khi thành công và 1 khi có lỗi.

```text
$ tvs doctor
Samsung Tizen (tizen): ready
  ok       tizen: /Users/me/tizen-studio/tools/ide/bin/tizen
  ok       sdb: /Users/me/tizen-studio/tools/sdb
LG webOS (webos): ready
  ok       ares-package: /opt/homebrew/bin/ares-package
  ...
Apple TV (tvOS, experimental) (tvos): not ready
  ok       pnpm: /opt/homebrew/bin/pnpm
  missing  ns: the NativeScript CLI of /Users/me/app/nativescript
           Install the project's dependencies: cd /Users/me/app/nativescript && pnpm install ...
macOS desktop (mac): ready
  ok       rustc: /Users/me/.cargo/bin/rustc
  ...
```

## Samsung Tizen {#tizen}

Công cụ: Tizen CLI (`tizen`) và `sdb`, đi kèm Tizen Studio. `tvs` tìm chúng trong `PATH`, trong biến `TIZEN_CLI` và `SDB`, hoặc trong `~/tizen-studio/`.

- `tvs build tizen` chép bản build web vào `dist-tv/tizen/app`, ghi `config.xml` và icon, ký bằng `tizen package -t wgt -s <profile>`, rồi ghi ra `dist-tv/<appName>.wgt`.
- `tvs install tizen` và `tvs run tizen` nhận `--device` là một serial lấy từ `tvs devices`, hoặc địa chỉ IP của TV (khi đó chạy `sdb connect <ip>:26101` trước). Không có `--device` thì dùng TV duy nhất đang kết nối.
- TV phải bật Developer Mode với IP của máy này là Host PC IP, và cùng mạng.

| Tuỳ chọn `tizen`  | Mặc định                 | Ý nghĩa                                                          |
| ----------------- | ------------------------ | ---------------------------------------------------------------- |
| `packageId`       | bắt buộc cho Tizen       | 10 chữ cái hoặc chữ số; `tvs init` tạo sẵn.                      |
| `appName`         | `name`, chỉ chữ và số    | Id ứng dụng là `<packageId>.<appName>`.                          |
| `widgetId`        | `"http://" + id`         | Id widget trong `config.xml`.                                    |
| `profile`         | xem phần Ký              | Certificate profile.                                             |
| `privileges`      | `[]`                     | Thêm quyền; quyền `internet` luôn có.                            |
| `access`          | `["*"]`                  | Các origin mà ứng dụng được truy cập.                            |
| `requiredVersion` | `"2.3"`                  | Phiên bản Tizen thấp nhất.                                       |

### Ký {#signing}

File `.wgt` được ký bằng một **certificate profile** của Tizen Studio: một chứng chỉ author và một chứng chỉ distributor của Samsung, tạo trong Certificate Manager, nơi giữ mật khẩu của chúng. `tvs` lấy profile từ `--profile`, nếu không có thì `tizen.profile`, rồi biến `TVS_TIZEN_PROFILE`, rồi profile đang active trong file profiles mà Tizen CLI dùng.

Khi TV báo `Check certificate error`, chứng chỉ distributor không chứa DUID của TV: hãy tạo một profile Samsung khi TV đang kết nối (Certificate Manager sẽ thêm DUID của nó) rồi truyền vào bằng `--profile`.

## LG webOS {#webos}

Công cụ: webOS CLI (`npm install -g @webos-tools/cli`): `ares-install`, `ares-launch`, `ares-setup-device`, và `ares-package`, cái này không bắt buộc.

- `tvs build webos` chép bản build web vào `dist-tv/webos/app`, ghi `appinfo.json` và các icon, rồi ghi `dist-tv/<id>_<version>_all.ipk` bằng `ares-package --no-minify`. Nếu không có `ares-package`, một bộ đóng gói có sẵn trong `tvs` tạo đúng cấu trúc đó bằng JavaScript.
- `tvs install webos` và `tvs run webos` chạy `ares-install` và `ares-launch` trên `--device <tên>` (một thiết bị đã thêm bằng `ares-setup-device`), hoặc trên thiết bị mặc định.

| Tuỳ chọn `webos`        | Mặc định                     | Ý nghĩa                                                            |
| ----------------------- | ---------------------------- | ------------------------------------------------------------------ |
| `id`                    | `id`, viết thường            | Id ứng dụng webOS (không dùng `com.palm`, `com.webos`, `com.lge`). |
| `vendor`                | `vendor`, nếu không thì `name` | Vendor trong `appinfo.json`.                                     |
| `largeIcon`             |                              | Một ảnh PNG 130 × 130.                                             |
| `resolution`            | `"1920x1080"`                | Độ phân giải của ứng dụng.                                         |
| `disableBackHistoryAPI` | `false`                      | Để ứng dụng tự xử lý phím Back.                                    |
| `packager`              | `"auto"`                     | `"ares"`, `"builtin"`, hoặc `"auto"`: dùng ares khi đã cài.        |
| `appinfo`               | `{}`                         | Thêm trường cho `appinfo.json`; chúng thắng các trường tự sinh.    |

## Apple TV (thử nghiệm) {#tvos}

tvOS **không có WebView**, nên bản build web không chạy được trên Apple TV. Thay vào đó ứng dụng chạy trong một **dự án NativeScript nhỏ nằm cạnh `src/`**, được khởi động bởi [`@tv-stack/nativescript`](/nativescript/), bản build webpack của nó biên dịch chính `src/` đó (xem [dự án](/nativescript/#project)). `tvs` chạy NativeScript CLI riêng của dự án này, trong thư mục `tvos.project` (mặc định `nativescript`):

```text
app/
  src/              ứng dụng, dùng chung với bản build web
  nativescript/     nativescript.config.ts, app/app.ts, webpack.config.js
  tvs.config.ts
```

- `tvs build tvos` chạy `pnpm exec ns build tvos` trong `nativescript/` (ra `platforms/tvos/build/`). Không có bước build web trước đó.
- `tvs run tvos` chạy `pnpm exec ns run tvos --emulator --no-hmr` (một simulator Apple TV đang bật), hoặc `--device <id> --no-hmr` cho một Apple TV đã ghép đôi. Không có `tvs install tvos`: NativeScript CLI cài ứng dụng như một phần của lần chạy.
- Cả hai chạy với `LC_ALL=en_US.UTF-8`: NativeScript CLI gộp các file xcconfig bằng gem `xcodeproj` của Ruby (`gem install --user-install xcodeproj`), gem này lỗi khi không có locale UTF-8.
- CLI là của chính dự án, `nativescript/node_modules/.bin/ns` (`nativescript` `9.2.0-tvos.0` trong devDependencies: chạy `pnpm install` ở đó). `ns` cài toàn cục không được dùng.
- Cần macOS, Xcode được chọn bằng `xcode-select`, và nền tảng tvOS của nó (`xcodebuild -downloadPlatform tvOS`). `tvs doctor` kiểm tra `pnpm`, `ns` của dự án, `xcodebuild` (của Xcode, không phải bản giả của Command Line Tools) và `xcrun`; `tvs devices` liệt kê các simulator Apple TV.

Những gì chạy được và chưa, tính đến tháng 12 năm 2026:

- **Phía NativeScript**: hỗ trợ tvOS của NativeScript được merge vào tháng 9 năm 2026 (runtime trên V8, các core module và nền tảng `tvos` của CLI), với simulator Apple TV, Apple TV đã ghép đôi và bản archive cho App Store. Nó chỉ được phát hành dưới tag npm `tvos` (`nativescript@9.2.0-tvos.0`, `@nativescript/tvos@9.1.0`); CLI bản ổn định (9.1.2) chưa có nền tảng `tvos`. Các phiên bản dự án cần nằm ở [Phiên bản](/nativescript/#versions).
- **Giới hạn của NativeScript CLI**: trên Apple TV ghép đôi qua mạng, không có hot reload, debugger hay luồng console.
- **tvs chưa kiểm thử**: các lệnh Apple TV có test với công cụ được giả lập, chưa chạy trên máy Mac có Xcode.

## Ứng dụng desktop {#desktop}

`mac`, `windows` và `linux` chạy bản build web trong một cửa sổ **Tauri 2**; `desktop` là nền tảng của hệ điều hành máy này. `tvs init desktop` tạo dự án Tauri cạnh `src/` (một `main.rs` Rust tối giản: bạn không viết Rust), `tvs` ghi `tauri.conf.json` của nó từ phần `desktop`, `tvs run desktop` mở một cửa sổ trên dev server, và `tvs build desktop` tạo các gói (`.app` và `.dmg`, file cài `.exe` hoặc `.msi`, `.deb`, `.AppImage` hoặc `.rpm`). Mỗi hệ điều hành chỉ build gói của chính nó: không có build chéo. Hướng dẫn đầy đủ: [Ứng dụng desktop](/cli/desktop).

## Ứng dụng điện thoại {#mobile}

`android` và `ios` chạy cùng bản build web trong một webview **Tauri 2**. `tvs init mobile` tạo dự án cạnh `src/` từ cùng mẫu với dự án desktop, `tvs` ghi `tauri.conf.json` và `Info.ios.plist` của nó từ các phần `mobile`, `android` và `ios`, `tvs run android` hoặc `tvs run ios` mở ứng dụng trên emulator, simulator hoặc điện thoại đang cắm, nạp từ dev server, và `tvs build` tạo một APK debug, AAB và APK release, một ứng dụng cho simulator hoặc một file `.ipa` đã ký. Mọi ứng dụng điện thoại cuộn như trang web, nằm trong vùng an toàn, lấy màu thanh trạng thái từ theme, và nhận nút Back của Android như phím `Escape`. Các tính năng native (lưu vào thư viện ảnh, bảng chia sẻ, chọn file và media) là plugin tuỳ chọn của `@tv-stack/native`, trên điện thoại và máy tính. Hướng dẫn đầy đủ: [Ứng dụng điện thoại](/cli/mobile).

## Nền tảng khác {#platforms}

Mỗi đích là một object `Platform` trong `@tv-stack/cli/node`: các công cụ của nó (cho `tvs doctor`), `build`, `install`, `launch`, `devices`, và nó có đóng gói bản build web hay không. Các lệnh chỉ gọi interface này, nên một đích mới chỉ là thêm một object, không phải sửa các lệnh.

```ts
import { main, PLATFORMS, type Platform } from "@tv-stack/cli/node";

// name, title, usesWebBuild, tools, build, install, launch, devices
const myTv: Platform = createMyTvPlatform();
await main(process.argv.slice(2), { platforms: { ...PLATFORMS, mytv: myTv } });
```

## Lỗi {#errors}

Mọi lỗi là một `TvsError` có thông báo nói cần làm gì, kèm một `code`: `BAD_ARGS`, `CONFIG_NOT_FOUND`, `BAD_CONFIG`, `TOOL_MISSING`, `TOOL_FAILED`, `NOT_BUILT` (chạy `tvs build` trước), `NO_DEVICE`, `UNSUPPORTED` (cả khi build nền tảng desktop của hệ điều hành khác, hoặc iOS ngoài máy Mac).

## Đã kiểm thử, và giới hạn {#limits}

- Unit test chạy mọi lệnh với các công cụ SDK được giả lập: cấu hình, `config.xml`, `appinfo.json`, đọc lại file `.ipk`, danh sách thiết bị và từng lệnh gọi công cụ.
- Thử tay với công cụ thật trên macOS: `tvs build all` với Tizen Studio và webOS CLI, và `tvs run tizen --device <IP>` trên một TV Samsung (build, ký, cài, mở).
- Chạy tay trên máy Mac: `tvs build desktop` và `tvs run desktop` với Rust và Tauri CLI (xem [Ứng dụng desktop](/cli/desktop#limits)).
- Chạy tay trên máy Mac với emulator Android: `tvs build android --debug`, `tvs install android` và `tvs run android`; trong CI của stack, APK debug của Android và ứng dụng iOS cho simulator, được mở trên một simulator (xem [Ứng dụng điện thoại](/cli/mobile#limits)).
- Chưa kiểm thử: bộ đóng gói `.ipk` có sẵn và `tvs run webos` trên TV LG, các lệnh Apple TV với Xcode, bản build desktop trên Windows và Linux, một điện thoại thật, và bản build iOS cho thiết bị.
- Không tải lên store, không ký cho webOS (ứng dụng webOS không do lập trình viên ký), và không theo dõi file: hãy dùng dev server web khi đang phát triển.

Tài liệu tham khảo đầy đủ là README của gói: https://github.com/tv-stack/stack/tree/main/packages/cli
