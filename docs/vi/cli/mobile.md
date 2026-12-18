---
title: Ứng dụng điện thoại
description: Cùng bản build web, thành ứng dụng Android và iOS trong một webview Tauri 2, với tvs build và tvs run, và các plugin native của @tv-stack/native.
order: 2
---

Bản build web của một ứng dụng tv-stack cũng chạy được thành **ứng dụng điện thoại** trên Android và iOS. `tvs` đặt nó vào một webview **Tauri 2**: engine web của hệ thống (WebView của Android, WKWebView của iOS) trong một lớp vỏ Rust nhỏ, với dự án Android Studio và Xcode được tạo sẵn cho bạn. Bạn không viết Rust, Kotlin hay Swift: các thiết lập của lớp vỏ lấy từ `tvs.config.ts`, và các tính năng native là plugin tuỳ chọn.

```bash
pnpm add -D @tauri-apps/cli@^2
pnpm exec tvs init mobile                  # tạo mobile/ cạnh src/
pnpm exec tvs doctor                       # target Rust, JDK, Android SDK và NDK, Xcode
pnpm exec tvs run android                  # ứng dụng trên emulator hoặc điện thoại, nạp từ dev server của web
pnpm exec tvs build android --debug        # một APK debug trong dist-tv/android/
pnpm exec tvs build ios --simulator        # một ứng dụng cho simulator trong dist-tv/ios/simulator/
```

<div class="figure"><img src="/cli/mobile-android.jpg" alt="Renderer bench thành ứng dụng Android trên emulator: màn hình chính nằm ngang, bên trong các thanh hệ thống, mang màu theme tối của nó" width="1280" height="590" loading="lazy" style="height:auto"><div class="caption">Renderer bench, build bằng <code>tvs build android --debug</code>, trên emulator Android 12: nằm bên trong các thanh hệ thống, và các thanh mang màu theme của nó.</div></div>

## Dự án {#project}

Dự án Tauri nằm **cạnh `src/`**, giống dự án desktop. `tvs init mobile` (hoặc `tvs init android`, `tvs init ios`) tạo nó trong thư mục `mobile.project` (mặc định `mobile`), từ cùng mẫu với [dự án desktop](/cli/desktop#project); lệnh giữ nguyên các file đã có (`--force` ghi lại chúng).

```text
app/
  src/                     ứng dụng, dùng chung cho mọi nền tảng
  mobile/
    src-tauri/
      Cargo.toml           gói Rust (tauri 2), với các dòng plugin do tvs ghi
      src/lib.rs           ứng dụng: mở webview, với các plugin
      src/main.rs          cho bản build desktop của cùng dự án
      src/plugins.rs       do tvs ghi từ plugins
      tauri.conf.json      do tvs ghi ở mỗi lần build và chạy trên điện thoại
      Info.ios.plist       do tvs ghi: được gộp vào Info.plist của ứng dụng iOS
      capabilities/tvs.json  quyền của các plugin, do tvs ghi
      icons/               tạo từ icon ở lần build đầu, gồm cả icon điện thoại
      gen/android, gen/apple  dự án Android Studio và Xcode (do Tauri CLI tạo, bị git bỏ qua)
  tvs.config.ts
```

- **`tauri.conf.json`** và **`Info.ios.plist`** được tạo từ `tvs.config.ts` ở mỗi lần `tvs build` và `tvs run` của `android` hoặc `ios`. Đừng sửa tay: hãy sửa cấu hình, và đặt mọi thiết lập Tauri khác vào `mobile.tauri`.
- **`gen/android`** và **`gen/apple`** được tạo bởi `tauri android init` và `tauri ios init` ở lần build đầu của mỗi nền tảng, và được tạo lại khi `mobile.identifier` đổi. Git bỏ qua chúng: chúng được dựng lại từ cấu hình và mẫu.
- Commit `mobile/` cùng `Cargo.lock` và các icon.

## Mọi ứng dụng điện thoại có gì {#shell}

Mọi ứng dụng điện thoại có **mobile shell**, một plugin nhỏ của `@tv-stack/cli` (Rust, Kotlin và Swift), với các mặc định giống web:

- **Cuộn** như trong trình duyệt: trang cuộn được và, trên iOS, nảy như trong trình duyệt của hệ thống.
- **Vùng an toàn**: trang được bố trí bên trong thanh trạng thái, thanh điều hướng, tai thỏ và bàn phím ảo. Các vùng đó mang màu theme.
- **Màu thanh trạng thái** theo theme của ứng dụng: `mobile.themeColor`, nếu không có thì `<meta name="theme-color">` của trang (theo cả khi trang đổi nó), nếu không có nữa thì màu nền của trang. Các icon trên thanh chuyển sang màu tối khi nền sáng.
- **Nút Back của Android đi tới ứng dụng**: trang nhận nó như phím `Escape` (`keyCode` 27), giống nút Back của remote TV, nên cùng một handler dùng được cho cả hai. Handler nào xử lý nó thì gọi `preventDefault()`. Khi không handler nào xử lý, webview lùi lại trong lịch sử, và ở trang đầu tiên thì ứng dụng đóng.
- **Hướng màn hình** theo `mobile.orientation`.

```ts
// Một handler Back cho remote TV và điện thoại Android.
addEventListener("keydown", (e) => {
  if (e.keyCode === 27 || e.keyCode === 10009 || e.keyCode === 461) {
    e.preventDefault(); // đã xử lý: trên Android ứng dụng vẫn mở
    router.back();
  }
});
```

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
  mobile: { themeColor: "#0b0d12", orientation: "any" },
  android: { minSdk: 24, signing: { keystore: "keys/release.jks", alias: "news" } },
  ios: { developmentTeam: "ABCDE12345" },
  plugins: ["photos", "share", "pick"],
});
```

| Tuỳ chọn `mobile` | Mặc định                                 | Ý nghĩa                                                                                                                  |
| ----------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `project`         | `"mobile"`                               | Thư mục của dự án Tauri, cạnh `src/`.                                                                                    |
| `identifier`      | `id`                                     | Tên gói Android và bundle id iOS: dạng DNS đảo ngược, mỗi phần bắt đầu bằng một chữ cái rồi chữ cái, chữ số hoặc `_` (không có `-`). |
| `themeColor`      | của trang                                | `#rrggbb`: màu của thanh trạng thái và các vùng an toàn.                                                                 |
| `orientation`     | `"any"`                                  | `"any"`, `"portrait"` hoặc `"landscape"`.                                                                                |
| `devCommand`      | `"vite --port 1420 --strictPort --host"` | Dev server mà `tvs run` khởi động trong thư mục của cấu hình (`--host`: điện thoại truy cập được qua mạng); `false` nếu bạn tự khởi động nó. |
| `devUrl`          | `"http://localhost:1420"`                | Địa chỉ của dev server đó.                                                                                               |
| `tauri`           | `{}`                                     | Các thiết lập `tauri.conf.json` khác, gộp đè lên các thiết lập được tạo.                                                 |

| Tuỳ chọn `android` | Mặc định                | Ý nghĩa                                                                                  |
| ------------------ | ----------------------- | ---------------------------------------------------------------------------------------- |
| `minSdk`           | `24`                    | API level Android thấp nhất (21 trở lên).                                                |
| `versionCode`      | từ `version`            | Số phiên bản cho store.                                                                  |
| `release`          | `["aab", "apk"]`        | Bản build release tạo ra gì: `aab` cho store, `apk` để cài trực tiếp.                    |
| `signing.keystore` | `TVS_ANDROID_KEYSTORE`  | Keystore release, đường dẫn tính từ thư mục của cấu hình. Đừng đưa nó vào git.            |
| `signing.alias`    | `TVS_ANDROID_KEY_ALIAS` | Alias của khoá trong đó.                                                                 |

| Tuỳ chọn `ios`         | Mặc định                 | Ý nghĩa                                                                                        |
| ---------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| `developmentTeam`      | `APPLE_DEVELOPMENT_TEAM` | Team id Apple 10 ký tự dùng để ký bản build cho thiết bị. Bản build simulator không cần.        |
| `minimumSystemVersion` | `"15.0"`                 | Phiên bản iOS thấp nhất.                                                                       |
| `exportMethod`         | `"app-store-connect"`    | Cách xuất `.ipa` của bản build cho thiết bị: `app-store-connect`, `release-testing` hoặc `debugging`. |
| `photoLibraryUsage`    | một câu có `name`        | Lời iOS hiển thị khi plugin `photos` lần đầu xin thêm vào thư viện ảnh.                        |

`plugins` liệt kê các [plugin native](#plugins) được build vào.

## Công cụ {#tools}

`tvs doctor` kiểm tra những gì mỗi nền tảng điện thoại cần, và nói cách cài những gì còn thiếu:

| Nền tảng | `tvs doctor` kiểm tra gì |
| -------- | ------------------------ |
| Cả hai   | `rustc`, `cargo` và Tauri CLI (như với [desktop](/cli/desktop#tools)). |
| Android  | Các target Rust (`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`), JDK 17 trở lên (`JAVA_HOME`, hoặc JDK của Android Studio), Android SDK (`ANDROID_HOME`, hoặc SDK của Android Studio) với platform-tools, một platform và build-tools, NDK (`NDK_HOME`, hoặc bản mới nhất trong SDK), `adb`. Tuỳ chọn: emulator, `apksigner` và `zipalign`. |
| iOS      | Các target Rust (`rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios`), Xcode (`xcodebuild`, không chỉ Command Line Tools), `simctl`, XcodeGen (`brew install xcodegen`). iOS chỉ build được trên máy Mac. |

```text
$ tvs doctor
...
Android (android): ready
  ok       rustc: /Users/me/.cargo/bin/rustc
  ok       cargo: /Users/me/.cargo/bin/cargo
  ok       rustup: /Users/me/.cargo/bin/rustup
  ok       tauri: /Users/me/app/node_modules/.bin/tauri
  ok       java: /opt/homebrew/opt/openjdk@21/bin/java
  ok       android-sdk: /Users/me/Library/Android/sdk
  ok       android-ndk: /Users/me/Library/Android/sdk/ndk/27.2.12479018
  ok       adb: /Users/me/Library/Android/sdk/platform-tools/adb
  ok       emulator: /Users/me/Library/Android/sdk/emulator/emulator
  ok       apksigner: /Users/me/Library/Android/sdk/build-tools/36.0.0/apksigner
  ok       zipalign: /Users/me/Library/Android/sdk/build-tools/36.0.0/zipalign
iOS (ios): not ready
  ok       rustc: /Users/me/.cargo/bin/rustc
  ok       cargo: /Users/me/.cargo/bin/cargo
  broken   rustup: /Users/me/.cargo/bin/rustup
           the Rust targets aarch64-apple-ios, aarch64-apple-ios-sim, x86_64-apple-ios are missing: run rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
  ok       tauri: /Users/me/app/node_modules/.bin/tauri
  broken   xcodebuild: /usr/bin/xcodebuild
           it needs Xcode, not only the Command Line Tools. Install Xcode from the App Store, open it once, then: sudo xcode-select -s /Applications/Xcode.app && xcodebuild -runFirstLaunch.
  broken   xcrun: /usr/bin/xcrun
           xcrun has no simctl: it needs Xcode. Install Xcode from the App Store, open it once, then: sudo xcode-select -s /Applications/Xcode.app && xcodebuild -runFirstLaunch.
  missing  xcodegen: make the Xcode project (the Tauri CLI runs it)
           Install XcodeGen: brew install xcodegen
```

## Chạy {#run}

`tvs run android` khởi động `mobile.devCommand`, rồi `tauri android dev`: ứng dụng mở trên emulator đang chạy hoặc trên chiếc điện thoại duy nhất đang cắm, và nạp từ dev server, trang tự tải lại mỗi khi có thay đổi. Khi không có thiết bị nào đang chạy, lệnh khởi động thiết bị ảo Android đầu tiên; khi có nhiều hơn một, truyền `--device <serial>` (lấy từ `tvs devices`).

`tvs run ios` làm tương tự trên simulator iOS đang bật (nếu không có thì simulator iPhone đầu tiên), hoặc trên `--device <tên>`.

`tvs install android` cài APK đã ký mới nhất mà `tvs build android` tạo, bằng `adb install -r` (`--device <serial>` để chọn thiết bị).

## Build {#build}

| Lệnh                        | Tạo ra gì                                                                                                                         |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `tvs build android --debug` | Một APK debug, ký bằng khoá debug: `dist-tv/android/<name>-<version>-debug.apk` (`name` viết thường, các từ nối bằng `-`), sẵn sàng cho `tvs install android`. |
| `tvs build android`         | AAB và APK release (`android.release`), được ký khi đã thiết lập [ký](#signing), nếu không thì là `-unsigned.aab` và `-unsigned.apk`. |
| `tvs build ios --simulator` | Một `.app` debug không ký cho simulator: `dist-tv/ios/simulator/`. Không cần tài khoản Apple.                                     |
| `tvs build ios`             | Một `.ipa` đã ký cho thiết bị, với `ios.developmentTeam` và `ios.exportMethod`: `dist-tv/ios/`.                                    |

- `--target` giới hạn những gì được biên dịch: `aarch64`, `armv7`, `i686`, `x86_64` trên Android (mặc định cả bốn; `aarch64` cho điện thoại và emulator trên Apple Silicon, `x86_64` cho emulator trên Intel); `aarch64-sim` hoặc `x86_64` cho simulator iOS.
- `--skip-web` đóng gói những gì `web.dir` đang có, như với các nền tảng khác.
- Điện thoại không nằm trong `tvs build all`: hãy build từng nền tảng riêng.

## Ký {#signing}

**Android.** Đặt `android.signing` (hoặc `TVS_ANDROID_KEYSTORE`, `TVS_ANDROID_KEY_ALIAS`) và chỉ đưa mật khẩu qua biến môi trường: `TVS_ANDROID_KEYSTORE_PASSWORD`, và `TVS_ANDROID_KEY_PASSWORD` khi khoá có mật khẩu riêng. `tvs` căn chỉnh APK (`zipalign -P 16`, cho trang nhớ 16 KB) và ký nó bằng `apksigner`, và ký AAB bằng `jarsigner`; mật khẩu tới các công cụ đó dưới dạng tham chiếu biến môi trường, không bao giờ nằm trên dòng lệnh, và cấu hình có trường mật khẩu sẽ bị từ chối. Đừng đưa keystore vào git; chẳng hạn hãy giữ nó làm secret của CI.

```bash
TVS_ANDROID_KEYSTORE_PASSWORD=... pnpm exec tvs build android
```

**iOS.** Bản build cho thiết bị được Xcode ký bằng các chứng chỉ của tài khoản Apple developer của bạn (Xcode, Settings, Accounts) và team id của `ios.developmentTeam` hoặc `APPLE_DEVELOPMENT_TEAM`. `tvs` không tự đọc chứng chỉ nào. Bản build simulator không cần những thứ đó.

## Plugin native {#plugins}

`@tv-stack/native` thêm tính năng native cho ứng dụng desktop và điện thoại. Mỗi plugin **phải bật ở hai chỗ**: một subpath mà trang import, và một plugin (Rust cùng Kotlin và Swift) mà `tvs` chỉ build vào ứng dụng khi `plugins` liệt kê nó. Ứng dụng không dùng plugin nào thì không chứa mã nào của chúng.

```bash
pnpm add @tv-stack/native
```

```ts
import { isNativeApp } from "@tv-stack/native";
import { saveToPhotos } from "@tv-stack/native/photos";
import { share } from "@tv-stack/native/share";
import { pickMedia, pickedUrl } from "@tv-stack/native/pick";

if (isNativeApp()) {
  canvas.toBlob((blob) => blob && saveToPhotos(blob, { album: "Shots" }));
  await share({ title: "Report", text: "This week", files: [{ data: pdfBlob, name: "report.pdf" }] });
  const [photo] = await pickMedia({ kind: "image" });
  if (photo) img.src = await pickedUrl(photo);
}
```

| Plugin   | Import                    | Làm gì                                                                                                                          | Kích thước (min+gzip) |
| -------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `photos` | `@tv-stack/native/photos` | `saveToPhotos(source, { kind, name, album })`: một ảnh hoặc video từ `Blob`, byte, một file đã chọn (`{ path }`) hoặc một URL.   | khoảng 1,4 KB         |
| `share`  | `@tv-stack/native/share`  | `share({ title, text, url, files })`: bảng chia sẻ của hệ thống; file dạng dữ liệu hoặc `{ path }`.                             | khoảng 1,3 KB         |
| `pick`   | `@tv-stack/native/pick`   | `pickFiles({ multiple, types })`, `pickMedia({ kind, multiple })`: bản sao trong cache của ứng dụng; `readPicked`, `pickedUrl`, `clearPicked`. | khoảng 0,9 KB |

| Plugin   | Android                              | iOS                              | macOS, Windows, Linux                     |
| -------- | ------------------------------------ | -------------------------------- | ----------------------------------------- |
| `photos` | media store (Pictures, Movies)       | thư viện Ảnh, chỉ thêm vào       | thư mục Pictures hoặc Movies của người dùng |
| `share`  | trình chọn chia sẻ                   | bảng chia sẻ                     | không có: `UNSUPPORTED`                   |
| `pick`   | trình chọn tài liệu, trình chọn ảnh  | trình chọn của Files và Ảnh      | hộp thoại mở file                         |

- Bên ngoài một ứng dụng do `tvs` build (trình duyệt, TV), `isNativeApp()` là `false` và mọi lời gọi bị từ chối với `NOT_NATIVE`.
- Lỗi là `NativeError` có `code`: `NOT_NATIVE`, `NOT_INCLUDED` (build không có plugin: thêm nó vào `plugins`), `UNSUPPORTED`, `DENIED` (quyền bị từ chối), `BAD_INPUT`, `FAILED`. Các trình chọn trả về `[]` khi người dùng huỷ.
- Quyền: Android 10 trở lên không cần quyền nào để thêm vào thư viện, và các trình chọn cũng không cần. iOS hỏi một lần trước khi thêm vào thư viện, với lời của `ios.photoLibraryUsage`.
- Trên Android, webview gửi dữ liệu tới ứng dụng dưới dạng JSON, nên một video lớn nên được lưu từ một file ứng dụng đang có (`{ path }`) hơn là từ một `Blob`.

Tài liệu tham khảo đầy đủ là README của gói: https://github.com/tv-stack/stack/tree/main/packages/native

## Ví dụ {#example}

`examples/renderer-bench/mobile/` trong repository stack là renderer bench thành ứng dụng điện thoại: `src/` không đổi của nó, nằm ngang, với cả ba plugin được build vào. Các trang của bench gọi `preventDefault()` với các phím Back mà chúng xử lý, nên nút Back của Android đi từ một trang bench về launcher, và từ đó thì đóng ứng dụng.

```bash
pnpm build
cd examples/renderer-bench
pnpm exec tvs build android --debug --target aarch64
pnpm exec tvs install android
pnpm exec tvs run android
```

## Đã kiểm thử, và giới hạn {#limits}

- Unit test chạy mọi lệnh điện thoại với công cụ được giả lập: `tauri.conf.json`, `Info.ios.plist`, các plugin trong `Cargo.toml`, các kiểm tra của doctor, bản build Android debug, release và đã ký, bản build iOS cho simulator và cho thiết bị, và thiết bị mà mỗi lần chạy chọn. Phía trang của các plugin được kiểm thử trên một bản thay thế IPC của Tauri.
- Chạy tay trên máy Mac (Apple Silicon) với emulator Android 12: `tvs doctor`, `tvs build android --debug`, `tvs install android`, `tvs run android`; lớp vỏ (vùng an toàn, màu thanh trạng thái, Back); cả ba plugin (một ảnh lưu vào Pictures, bảng chia sẻ với một file, một file đã chọn được đọc lại).
- Trong CI của stack: APK debug Android của bench trên Linux, và ứng dụng iOS cho simulator của nó trên macOS, được mở trên một simulator.
- Chưa kiểm thử: một điện thoại thật, bản release ký bằng keystore thật, bản build iOS cho thiết bị (cần tài khoản Apple developer), và các plugin iOS bằng tay.
- Không tải lên store. iOS chỉ build được trên máy Mac. WebView là của chính điện thoại: hãy nhắm tới Chromium 68 trở lên, như trên TV.
