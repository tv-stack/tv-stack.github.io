---
title: Phone apps
description: The same web build as an Android and iOS app, in a Tauri 2 webview, with tvs build and tvs run, and native plugins from @tv-stack/native.
order: 2
---

A tv-stack app's web build also runs as a **phone app** on Android and iOS. `tvs` puts it in a **Tauri 2** webview: the system's web engine (Android's WebView, iOS's WKWebView) in a small Rust shell, with the Android Studio and Xcode projects made for you. You write no Rust, Kotlin or Swift: the shell's settings come from `tvs.config.ts`, and native features are opt-in plugins.

```bash
pnpm add -D @tauri-apps/cli@^2
pnpm exec tvs init mobile                  # writes mobile/ beside src/
pnpm exec tvs doctor                       # Rust targets, JDK, Android SDK and NDK, Xcode
pnpm exec tvs run android                  # the app on an emulator or phone, on the web dev server
pnpm exec tvs build android --debug        # a debug APK in dist-tv/android/
pnpm exec tvs build ios --simulator        # a simulator app in dist-tv/ios/simulator/
```

<div class="figure"><img src="/cli/mobile-android.jpg" alt="The renderer bench as an Android app on an emulator: the home screen in landscape, inside the system bars, which show its dark theme color" width="1280" height="590" loading="lazy" style="height:auto"><div class="caption">The renderer bench, built with <code>tvs build android --debug</code>, on an Android 12 emulator: laid out inside the system bars, which take its theme color.</div></div>

## The project {#project}

The Tauri project sits **beside `src/`**, as the desktop one does. `tvs init mobile` (or `tvs init android`, `tvs init ios`) writes it in the folder `mobile.project` (default `mobile`), from the same template as the [desktop project](/cli/desktop#project); it keeps the files that already exist (`--force` writes them again).

```text
app/
  src/                     the app, shared with every platform
  mobile/
    src-tauri/
      Cargo.toml           the Rust package (tauri 2), with the plugins' lines tvs writes
      src/lib.rs           the app: opens the webview, with the plugins
      src/main.rs          for a desktop build of the same project
      src/plugins.rs       written by tvs from plugins
      tauri.conf.json      written by tvs on every phone build and run
      Info.ios.plist       written by tvs: merged into the iOS app's Info.plist
      capabilities/tvs.json  the plugins' permissions, written by tvs
      icons/               made from icon on the first build, phone icons included
      gen/android, gen/apple  the Android Studio and Xcode projects (made by the Tauri CLI, git-ignored)
  tvs.config.ts
```

- **`tauri.conf.json`** and **`Info.ios.plist`** are generated from `tvs.config.ts` on every `tvs build` and `tvs run` of `android` or `ios`. Do not edit them: change the config, and put any other Tauri setting in `mobile.tauri`.
- **`gen/android`** and **`gen/apple`** are made by `tauri android init` and `tauri ios init` on the first build of each, and made again when `mobile.identifier` changes. They are git-ignored: they come back from the config and the template.
- Commit `mobile/` with `Cargo.lock` and the icons.

## What every phone app gets {#shell}

Every phone app has the **mobile shell**, a small plugin of `@tv-stack/cli` (Rust, Kotlin and Swift), with web-like defaults:

- **Scrolling** as in a browser: the page scrolls and, on iOS, bounces as it does in the system browser.
- **Safe areas**: the page is laid out inside the status bar, the navigation bar, the notch and the on-screen keyboard. Those areas show the theme color.
- **The status bar color** follows the app's theme: `mobile.themeColor`, else the page's `<meta name="theme-color">` (followed when the page changes it), else the page's background. The bar's icons turn dark on a light color.
- **Android's Back button goes to the app**: the page gets it as an `Escape` key (`keyCode` 27), like a TV remote's Back, so the same handler serves both. A handler that takes it calls `preventDefault()`. When none does, the webview goes back in its history, and on the first page the app closes.
- **The orientation** of `mobile.orientation`.

```ts
// One Back handler for TV remotes and Android phones.
addEventListener("keydown", (e) => {
  if (e.keyCode === 27 || e.keyCode === 10009 || e.keyCode === 461) {
    e.preventDefault(); // handled: on Android the app stays open
    router.back();
  }
});
```

## The config {#config}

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

| `mobile` option | Default                                  | What it is                                                                                                       |
| --------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `project`       | `"mobile"`                               | The folder of the Tauri project, beside `src/`.                                                                  |
| `identifier`    | `id`                                     | The Android package name and iOS bundle id: reverse-DNS, each part a letter then letters, digits or `_` (no `-`). |
| `themeColor`    | the page's                               | `#rrggbb`: the status bar's and the safe areas' color.                                                          |
| `orientation`   | `"any"`                                  | `"any"`, `"portrait"` or `"landscape"`.                                                                          |
| `devCommand`    | `"vite --port 1420 --strictPort --host"` | The dev server `tvs run` starts in the config's folder (`--host`: a phone reaches it over the network); `false` if you start it yourself. |
| `devUrl`        | `"http://localhost:1420"`                | The address of that dev server.                                                                                  |
| `tauri`         | `{}`                                     | More `tauri.conf.json` settings, merged over the generated ones.                                                 |

| `android` option   | Default                 | What it is                                                                            |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------- |
| `minSdk`           | `24`                    | The lowest Android API level (21 or more).                                            |
| `versionCode`      | from `version`          | The store's version number.                                                           |
| `release`          | `["aab", "apk"]`        | What a release build makes: `aab` for a store, `apk` to install directly.             |
| `signing.keystore` | `TVS_ANDROID_KEYSTORE`  | The release keystore, a path from the config's folder. Keep it out of git.            |
| `signing.alias`    | `TVS_ANDROID_KEY_ALIAS` | The key's alias in it.                                                                |

| `ios` option           | Default                  | What it is                                                                                  |
| ---------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| `developmentTeam`      | `APPLE_DEVELOPMENT_TEAM` | The 10-character Apple team id that signs a device build. A simulator build needs none.    |
| `minimumSystemVersion` | `"15.0"`                 | The lowest iOS version.                                                                     |
| `exportMethod`         | `"app-store-connect"`    | How a device build's `.ipa` is exported: `app-store-connect`, `release-testing` or `debugging`. |
| `photoLibraryUsage`    | a sentence with `name`   | The text iOS shows when the `photos` plugin first asks to add to the library.               |

`plugins` lists the [native plugins](#plugins) to build in.

## Tools {#tools}

`tvs doctor` checks what each phone platform needs, and says how to get what is missing:

| Platform | What `tvs doctor` checks                                                                                                                                                                                         |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Both     | `rustc`, `cargo` and the Tauri CLI (as for [desktops](/cli/desktop#tools)).                                                                                                                                      |
| Android  | The Rust targets (`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`), a JDK 17 or later (`JAVA_HOME`, or Android Studio's), the Android SDK (`ANDROID_HOME`, or Android Studio's) with platform-tools, a platform and build-tools, the NDK (`NDK_HOME`, or the newest in the SDK), `adb`. Optional: the emulator, `apksigner` and `zipalign`. |
| iOS      | The Rust targets (`rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios`), Xcode (`xcodebuild`, not only the Command Line Tools), `simctl`, XcodeGen (`brew install xcodegen`). iOS builds only on a Mac. |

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

## Run {#run}

`tvs run android` starts `mobile.devCommand`, then `tauri android dev`: the app opens on the running emulator or the one connected phone, and loads the dev server, which reloads on every change. With no device running, it starts the first Android virtual device; with more than one, pass `--device <serial>` (from `tvs devices`).

`tvs run ios` does the same on the booted iOS simulator (else the first iPhone simulator), or on `--device <name>`.

`tvs install android` installs the newest signed APK `tvs build android` wrote, with `adb install -r` (`--device <serial>` to pick one).

## Build {#build}

| Command                           | What it makes                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `tvs build android --debug`       | A debug APK, signed with the debug key: `dist-tv/android/<name>-<version>-debug.apk` (`name` in lowercase, with `-` between words), ready for `tvs install android`.                |
| `tvs build android`               | The release AAB and APK (`android.release`), signed when [signing](#signing) is set, else `-unsigned.aab` and `-unsigned.apk`.        |
| `tvs build ios --simulator`       | An unsigned debug `.app` for the simulator: `dist-tv/ios/simulator/`. No Apple account needed.                                       |
| `tvs build ios`                   | A signed `.ipa` for devices, with `ios.developmentTeam` and `ios.exportMethod`: `dist-tv/ios/`.                                       |

- `--target` limits what is compiled: `aarch64`, `armv7`, `i686`, `x86_64` on Android (default all four; `aarch64` for phones and Apple Silicon emulators, `x86_64` for Intel ones); `aarch64-sim` or `x86_64` for the iOS simulator.
- `--skip-web` packages what `web.dir` holds, as for the other platforms.
- Phones are not part of `tvs build all`: build each on its own.

## Signing {#signing}

**Android.** Set `android.signing` (or `TVS_ANDROID_KEYSTORE`, `TVS_ANDROID_KEY_ALIAS`) and give the passwords in the environment only: `TVS_ANDROID_KEYSTORE_PASSWORD`, and `TVS_ANDROID_KEY_PASSWORD` when the key has its own. `tvs` aligns the APK (`zipalign -P 16`, for 16 KB pages) and signs it with `apksigner`, and signs the AAB with `jarsigner`; the passwords reach those tools as environment references, never on a command line, and a config with a password field is refused. Keep the keystore out of git, as a CI secret for example.

```bash
TVS_ANDROID_KEYSTORE_PASSWORD=... pnpm exec tvs build android
```

**iOS.** A device build is signed by Xcode with the certificates of your Apple developer account (Xcode, Settings, Accounts) and the team id of `ios.developmentTeam` or `APPLE_DEVELOPMENT_TEAM`. `tvs` reads no certificate itself. A simulator build needs none of it.

## Native plugins {#plugins}

`@tv-stack/native` adds native features to the desktop and phone apps. Each is **opt in twice**: a subpath the page imports, and a plugin (Rust with Kotlin and Swift) that `tvs` builds into the app only when `plugins` lists it. An app that uses none has none of their code.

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

| Plugin   | Import                    | What it does                                                                                                                         | Size (min+gzip) |
| -------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| `photos` | `@tv-stack/native/photos` | `saveToPhotos(source, { kind, name, album })`: an image or a video from a `Blob`, bytes, a picked file (`{ path }`) or a URL.        | about 1.4 KB    |
| `share`  | `@tv-stack/native/share`  | `share({ title, text, url, files })`: the system share sheet; files as data or `{ path }`.                                           | about 1.3 KB    |
| `pick`   | `@tv-stack/native/pick`   | `pickFiles({ multiple, types })`, `pickMedia({ kind, multiple })`: copies in the app's cache; `readPicked`, `pickedUrl`, `clearPicked`. | about 0.9 KB    |

| Plugin   | Android                                  | iOS                         | macOS, Windows, Linux                  |
| -------- | ---------------------------------------- | --------------------------- | -------------------------------------- |
| `photos` | the media store (Pictures, Movies)       | the Photos library, add only | the user's Pictures or Movies folder   |
| `share`  | the share chooser                        | the share sheet             | none: `UNSUPPORTED`                    |
| `pick`   | the document picker, the photo picker    | the Files and Photos pickers | the open dialog                        |

- Outside an app `tvs` built (a browser, a TV), `isNativeApp()` is `false` and every call rejects with `NOT_NATIVE`.
- Errors are `NativeError` with a `code`: `NOT_NATIVE`, `NOT_INCLUDED` (built without the plugin: add it to `plugins`), `UNSUPPORTED`, `DENIED` (a permission refused), `BAD_INPUT`, `FAILED`. Pickers resolve with `[]` when the user cancels.
- Permissions: Android 10 and later need none to add to the library, and the pickers need none. iOS asks once before adding to the library, with the text of `ios.photoLibraryUsage`.
- On Android the webview sends data to the app as JSON, so a large video is better saved from a file the app has (`{ path }`) than from a `Blob`.

The full reference is the package README: https://github.com/tv-stack/stack/tree/main/packages/native

## The example {#example}

`examples/renderer-bench/mobile/` in the stack repository is the renderer bench as a phone app: its unchanged `src/` in landscape, with the three plugins built in. The bench's pages call `preventDefault()` on the Back keys they handle, so Android's Back button goes from a bench page to the launcher, and closes the app from there.

```bash
pnpm build
cd examples/renderer-bench
pnpm exec tvs build android --debug --target aarch64
pnpm exec tvs install android
pnpm exec tvs run android
```

## Tested, and limits {#limits}

- Unit tests run every phone command with the tools mocked: `tauri.conf.json`, `Info.ios.plist`, the plugins in `Cargo.toml`, the doctor's checks, the debug, release and signed Android builds, the simulator and device iOS builds, and the device each run picks. The plugins' page side is tested on a stand-in of Tauri's IPC.
- By hand on a Mac (Apple Silicon) with an Android 12 emulator: `tvs doctor`, `tvs build android --debug`, `tvs install android`, `tvs run android`; the shell (insets, status bar color, Back); the three plugins (an image saved to Pictures, the share sheet with a file, a picked file read back).
- In the stack's CI: the bench's Android debug APK on Linux, and its iOS simulator app on macOS, started on a simulator.
- Not tested yet: a physical phone, a release signed with a real keystore, an iOS device build (it needs an Apple developer account), the iOS plugins by hand.
- No store upload. iOS builds only on a Mac. The WebView is the phone's own: aim at Chromium 68 and newer, as on TVs.
