---
title: "@tv-stack/cli"
description: tvs, one CLI to build, package, install and run tv-stack apps on Samsung Tizen, LG webOS, desktops (macOS, Windows, Linux), phones (Android, iOS) and, experimentally, Apple TV.
order: 6
nav: "@tv-stack/cli"
source: https://github.com/tv-stack/stack
---

`@tv-stack/cli` is `tvs`: one command line for the whole way from a web build to an app running on a TV. It runs the app's web build (Vite), packages it for **Samsung Tizen** (a signed `.wgt`) and **LG webOS** (an `.ipk`), installs and starts it on a TV, lists the devices each SDK sees, and checks the SDK tools. The same web build runs as a **desktop app** on macOS, Windows and Linux, in a Tauri 2 window (see [Desktop apps](/cli/desktop)), and as a **phone app** on Android and iOS, in a Tauri 2 webview, with opt-in native plugins (see [Phone apps](/cli/mobile)). **Apple TV** is experimental: tvOS has no WebView, so `tvs` builds and runs the app's NativeScript project there ([`@tv-stack/nativescript`](/nativescript/), from the same `src/`).

It is a **devDependency**. `tvs.config.ts` and the `tvs` binary run in Node; nothing of the package goes into the app's bundle, and the stack's size check fails if it ever does.

## What it gives you

- **One typed config**: `tvs.config.ts` with `defineConfig`: the app id, name, version, icon, the web build, and a section per platform. `tvs` checks all of it before it runs anything, and lists every problem at once.
- **One set of commands for every target**: `tvs build`, `tvs install`, `tvs run`, `tvs devices`, `tvs doctor`, the same for Tizen, webOS, the desktops and the phones.
- **The SDKs wrapped, not replaced**: `tvs` calls the Tizen CLI, `sdb`, the webOS CLI, the Tauri CLI and the project's NativeScript CLI. A missing tool is named with how to get it; a failing one shows the end of its output and, for known failures, what to do.
- **No secrets**: `tvs` never asks for, reads or stores a signing password. Tizen signs with a Tizen Studio certificate profile, which keeps its own passwords.

## Install

```bash
pnpm add -D @tv-stack/cli
pnpm exec tvs init      # writes tvs.config.ts
pnpm exec tvs doctor    # which SDK tools are there, and how to get the others
```

Node 22.12 or later. Install the SDKs only for the platforms you use (see the platform sections).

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
  tizen: { packageId: "AbCdE12345", profile: "my-tv" },
  webos: { packager: "auto" },
  tvos: { project: "nativescript" },
  desktop: { window: { width: 1280, height: 720 }, bundle: ["dmg", "nsis", "appimage", "deb"] },
});
```

`tvs init` writes this file from `package.json`, with a new random Tizen package id. `defineConfig` only types the object. TypeScript configs load natively on Node 22.18 and later; on 22.13 to 22.17 `tvs` strips the types itself; on 22.12 name the file `tvs.config.js`. Every command takes `--config <file>`.

| Option        | Default        | What it is                                                                                     |
| ------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| `id`          | required       | The app id, reverse-DNS (`com.example.news`).                                                  |
| `name`        | required       | The name the TV shows.                                                                         |
| `version`     | required       | `major.minor.patch`, numbers only.                                                             |
| `description` |                | A short description (Tizen).                                                                   |
| `vendor`      |                | Who makes the app.                                                                             |
| `icon`        | a placeholder  | A square PNG. Tizen shows 117 × 117, webOS 80 × 80. Without one, `tvs` writes a plain icon.    |
| `web.command` | `"vite build"` | The web build, run in the config's folder with `node_modules/.bin` on the `PATH`; `false` skips it. |
| `web.dir`     | `"dist"`       | The folder the web build writes.                                                               |
| `web.entry`   | `"index.html"` | The page the TV opens.                                                                         |
| `outDir`      | `"dist-tv"`    | Where packages are written.                                                                    |

The `tizen`, `webos` and `tvos` sections are in the platform sections below; `desktop` is on the [Desktop apps](/cli/desktop#config) page; `mobile`, `android`, `ios` and `plugins` on the [Phone apps](/cli/mobile#config) page.

## Commands {#commands}

| Command                          | What it does                                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `tvs init`                       | Writes `tvs.config.ts`. `--id`, `--name`; `--force` to overwrite.                                          |
| `tvs init desktop`               | Writes the Tauri project of the desktop apps beside `src/`. `--force` to write its files again.            |
| `tvs init mobile`                | Writes the Tauri project of the phone apps beside `src/` (also `tvs init android`, `tvs init ios`). `--force` to write its files again. |
| `tvs build <platform>`           | Runs the web build, then packages. `tizen`, `webos`, `tvos`, `mac`, `windows`, `linux`, `desktop` (this computer's OS), `android`, `ios`, or `all` (Tizen, webOS and this computer's desktop when the app has a Tauri project; one web build; phones are built on their own). |
| `tvs install <platform>`         | Installs the package `tvs build` wrote. `--device <name>`.                                                 |
| `tvs run <platform>`             | Builds, installs and starts the app. `--device <name>`, `--no-build`, `--skip-web`. On a desktop or phone platform: the app on the web dev server, in a window, on an emulator, a simulator or a connected phone. |
| `tvs devices`                    | The devices each SDK sees: Tizen TVs, webOS devices, Apple TV and iOS simulators, Android phones and virtual devices, this computer. |
| `tvs doctor`                     | Which tools are installed, missing or broken, and how to get the missing ones.                             |

`tvs build` also takes `--skip-web` (package what `web.dir` holds), `--profile <name>` (Tizen) and `--packager <auto|ares|builtin>` (webOS), and for phones `--debug`, `--simulator` (iOS) and `--target <list>`. The exit code is 0 on success and 1 on an error.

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

Tools: the Tizen CLI (`tizen`) and `sdb`, from Tizen Studio. `tvs` finds them on the `PATH`, in the `TIZEN_CLI` and `SDB` variables, or in `~/tizen-studio/`.

- `tvs build tizen` copies the web build into `dist-tv/tizen/app`, writes `config.xml` and the icon, signs with `tizen package -t wgt -s <profile>`, and writes `dist-tv/<appName>.wgt`.
- `tvs install tizen` and `tvs run tizen` take `--device` as a serial from `tvs devices`, or a TV's IP address (then `sdb connect <ip>:26101` first). Without `--device` they use the only connected TV.
- The TV must be in Developer Mode with this computer's IP as Host PC IP, on the same network.

| `tizen` option    | Default                    | What it is                                                         |
| ----------------- | -------------------------- | ------------------------------------------------------------------ |
| `packageId`       | required for Tizen         | 10 letters or digits; `tvs init` makes one.                        |
| `appName`         | `name`, letters and digits | The application id is `<packageId>.<appName>`.                     |
| `widgetId`        | `"http://" + id`           | The widget id in `config.xml`.                                     |
| `profile`         | see Signing                | The certificate profile.                                           |
| `privileges`      | `[]`                       | More privileges; `internet` is always there.                       |
| `access`          | `["*"]`                    | The origins the app may reach.                                     |
| `requiredVersion` | `"2.3"`                    | The lowest Tizen version.                                          |

### Signing {#signing}

The `.wgt` is signed with a Tizen Studio **certificate profile**: an author certificate and a Samsung distributor certificate, made in the Certificate Manager, which keeps their passwords. `tvs` takes the profile from `--profile`, else `tizen.profile`, else the `TVS_TIZEN_PROFILE` variable, else the active profile of the profiles file the Tizen CLI uses.

When the TV answers `Check certificate error`, the distributor certificate does not list the TV's DUID: make a Samsung profile with the TV connected (the Certificate Manager adds its DUID) and pass it with `--profile`.

## LG webOS {#webos}

Tools: the webOS CLI (`npm install -g @webos-tools/cli`): `ares-install`, `ares-launch`, `ares-setup-device`, and `ares-package`, which is optional.

- `tvs build webos` copies the web build into `dist-tv/webos/app`, writes `appinfo.json` and the icons, and writes `dist-tv/<id>_<version>_all.ipk` with `ares-package --no-minify`. Without `ares-package`, a packer built into `tvs` writes the same layout in JavaScript.
- `tvs install webos` and `tvs run webos` run `ares-install` and `ares-launch` on `--device <name>` (a device added with `ares-setup-device`), or on the default device.

| `webos` option          | Default               | What it is                                                     |
| ----------------------- | --------------------- | -------------------------------------------------------------- |
| `id`                    | `id`, lowercase       | The webOS app id (not `com.palm`, `com.webos`, `com.lge`).     |
| `vendor`                | `vendor`, else `name` | The vendor in `appinfo.json`.                                  |
| `largeIcon`             |                       | A 130 × 130 PNG.                                               |
| `resolution`            | `"1920x1080"`         | The app's resolution.                                          |
| `disableBackHistoryAPI` | `false`               | Let the app handle the Back key itself.                        |
| `packager`              | `"auto"`              | `"ares"`, `"builtin"`, or `"auto"`: ares when it is installed. |
| `appinfo`               | `{}`                  | More `appinfo.json` fields; they win over the generated ones.  |

## Apple TV (experimental) {#tvos}

tvOS has **no WebView**, so the web build cannot run on Apple TV. The app runs there instead in a small **NativeScript project beside its `src/`**, booted by [`@tv-stack/nativescript`](/nativescript/), whose webpack build compiles the same `src/` (see [the project](/nativescript/#project)). `tvs` runs that project's own NativeScript CLI, in the folder `tvos.project` (default `nativescript`):

```text
app/
  src/              the app, shared with the web build
  nativescript/     nativescript.config.ts, app/app.ts, webpack.config.js
  tvs.config.ts
```

- `tvs build tvos` runs `pnpm exec ns build tvos` in `nativescript/` (into `platforms/tvos/build/`). There is no web build first.
- `tvs run tvos` runs `pnpm exec ns run tvos --emulator --no-hmr` (a booted Apple TV simulator), or `--device <id> --no-hmr` for a paired Apple TV. There is no `tvs install tvos`: the NativeScript CLI installs as part of a run.
- Both run with `LC_ALL=en_US.UTF-8`: the NativeScript CLI merges xcconfig files with Ruby's `xcodeproj` gem (`gem install --user-install xcodeproj`), which fails without a UTF-8 locale.
- The CLI is the project's own, `nativescript/node_modules/.bin/ns` (`nativescript` `9.2.0-tvos.0` in its devDependencies: run `pnpm install` there). A global `ns` is not used.
- It needs macOS, Xcode selected with `xcode-select`, and its tvOS platform (`xcodebuild -downloadPlatform tvOS`). `tvs doctor` checks `pnpm`, the project's `ns`, `xcodebuild` (Xcode's, not the Command Line Tools' shim) and `xcrun`; `tvs devices` lists the Apple TV simulators.

What works and what does not, as of December 2026:

- **Upstream**: NativeScript's tvOS support was merged in September 2026 (the runtime on V8, the core modules and the CLI's `tvos` platform), with the Apple TV simulator, paired Apple TVs and App Store archives. It ships on the `tvos` npm tag only (`nativescript@9.2.0-tvos.0`, `@nativescript/tvos@9.1.0`); the stable CLI (9.1.2) has no `tvos` platform yet. The versions the project needs are in [Versions](/nativescript/#versions).
- **Limits of the NativeScript CLI**: on a network-paired Apple TV, no hot reload, debugger or console streaming.
- **Not tested by tvs**: the Apple TV commands are covered by tests with the tools mocked, not yet on a Mac with Xcode.

## Desktop apps {#desktop}

`mac`, `windows` and `linux` run the web build in a **Tauri 2** window; `desktop` is the one of this computer's OS. `tvs init desktop` writes the Tauri project beside `src/` (a minimal Rust `main.rs`: you write no Rust), `tvs` writes its `tauri.conf.json` from the `desktop` section, `tvs run desktop` opens a window on the dev server, and `tvs build desktop` makes the packages (`.app` and `.dmg`, a setup `.exe` or `.msi`, `.deb`, `.AppImage` or `.rpm`). Each OS builds only its own packages: there is no cross-building. The whole guide: [Desktop apps](/cli/desktop).

## Phone apps {#mobile}

`android` and `ios` run the same web build in a **Tauri 2** webview. `tvs init mobile` writes the project beside `src/` from the same template as the desktop one, `tvs` writes its `tauri.conf.json` and `Info.ios.plist` from the `mobile`, `android` and `ios` sections, `tvs run android` or `tvs run ios` opens the app on an emulator, a simulator or a connected phone on the dev server, and `tvs build` makes a debug APK, a release AAB and APK, a simulator app or a signed `.ipa`. Every phone app scrolls like a web page, stays inside the safe areas, takes its status bar color from the theme, and gets Android's Back button as an `Escape` key. Native features (save to the photo library, the share sheet, file and media pickers) are opt-in plugins of `@tv-stack/native`, on phones and desktops. The whole guide: [Phone apps](/cli/mobile).

## Another platform {#platforms}

Each target is a `Platform` object in `@tv-stack/cli/node`: its tools (for `tvs doctor`), `build`, `install`, `launch`, `devices`, and whether it packages the web build. The commands call only this interface, so another target is one more object, without a change to the commands.

```ts
import { main, PLATFORMS, type Platform } from "@tv-stack/cli/node";

// name, title, usesWebBuild, tools, build, install, launch, devices
const myTv: Platform = createMyTvPlatform();
await main(process.argv.slice(2), { platforms: { ...PLATFORMS, mytv: myTv } });
```

## Errors {#errors}

Every error is a `TvsError` whose message says what to do, with a `code`: `BAD_ARGS`, `CONFIG_NOT_FOUND`, `BAD_CONFIG`, `TOOL_MISSING`, `TOOL_FAILED`, `NOT_BUILT` (run `tvs build` first), `NO_DEVICE`, `UNSUPPORTED` (also a desktop platform of another OS, or iOS off a Mac).

## Tested, and limits {#limits}

- Unit tests run every command with the SDK tools mocked: the config, `config.xml`, `appinfo.json`, the `.ipk` read back, the device lists and each tool call.
- By hand with the real tools on macOS: `tvs build all` with Tizen Studio and the webOS CLI, and `tvs run tizen --device <IP>` on a Samsung TV (build, sign, install, start).
- By hand on a Mac: `tvs build desktop` and `tvs run desktop` with Rust and the Tauri CLI (see [Desktop apps](/cli/desktop#limits)).
- By hand on a Mac with an Android emulator: `tvs build android --debug`, `tvs install android` and `tvs run android`; in the stack's CI, the Android debug APK and the iOS simulator app, started on a simulator (see [Phone apps](/cli/mobile#limits)).
- Not tested yet: the built-in `.ipk` packer and `tvs run webos` on an LG TV, the Apple TV commands with Xcode, the desktop builds on Windows and Linux, a physical phone, and the iOS device build.
- No store upload, no webOS signing (webOS apps are not signed by the developer), and no file watching: use the web dev server while you work.

The full reference is the package README: https://github.com/tv-stack/stack/tree/main/packages/cli
