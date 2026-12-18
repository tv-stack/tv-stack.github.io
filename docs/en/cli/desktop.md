---
title: Desktop apps
description: The same web build as a desktop app on macOS, Windows and Linux, in a Tauri 2 window, with tvs build and tvs run.
order: 1
---

A tv-stack app's web build also runs as a **desktop app** on macOS, Windows and Linux. `tvs` puts it in a **Tauri 2** window: the system's web engine (WKWebView on macOS, WebView2 on Windows, WebKitGTK on Linux) in a small Rust shell. You write no Rust: the shell only opens the window, and its settings come from `tvs.config.ts`.

```bash
pnpm add -D @tauri-apps/cli@^2
pnpm exec tvs init desktop     # writes desktop/ beside src/
pnpm exec tvs doctor           # Rust, the Tauri CLI, and what this OS needs
pnpm exec tvs run desktop      # a window on the web dev server
pnpm exec tvs build desktop    # the release build and this OS's packages, in dist-tv/<platform>/
```

## The project {#project}

The Tauri project sits **beside `src/`**, as the [NativeScript project](/cli/#tvos) of Apple TV does. `tvs init desktop` writes it in the folder `desktop.project` (default `desktop`); it needs `tvs.config.ts` first, and keeps the files that already exist (`--force` writes them again).

```text
app/
  src/                 the app, shared with every platform
  desktop/
    src-tauri/
      Cargo.toml       the Rust package (tauri 2), with the plugins' lines tvs writes
      build.rs
      src/lib.rs       the app: opens the window, with the plugins
      src/main.rs      the minimal main: runs the app of lib.rs
      src/plugins.rs   written by tvs from plugins
      tauri.conf.json  written by tvs on every desktop build and run
      capabilities/tvs.json  the plugins' permissions, written by tvs
      icons/           made from icon on the first build
  tvs.config.ts
```

- **`lib.rs`** opens the window that `tauri.conf.json` describes, with the plugins of `plugins.rs`, and does nothing else; `main.rs` runs it. The app itself is the web build in that window. The [phone apps](/cli/mobile#project) use the same template.
- **`tauri.conf.json`** is generated from `tvs.config.ts` on every `tvs build` and `tvs run` of a desktop platform: the name, the version, the identifier, the window (it opens `web.entry`), `web.dir` as the files the window loads, the dev server's address and the icons. Do not edit it by hand: change `tvs.config.ts`, and put any other Tauri setting in `desktop.tauri`. The file stays on disk, so `cargo` and editors keep working.
- **The icons** are made once with `tauri icon` from the config's `icon` (a square PNG, up to 1024 × 1024), or from a plain placeholder, when `src-tauri/icons/` has none. Delete the folder to make them again.
- Commit `desktop/` with `Cargo.lock`. Its `.gitignore` leaves out Rust's output (`src-tauri/target/`, about 1 GB after a build).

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
  desktop: {
    window: { width: 1280, height: 720, fullscreen: false },
    bundle: ["dmg", "nsis", "appimage", "deb"],
  },
});
```

| `desktop` option    | Default                           | What it is                                                                                     |
| ------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `project`           | `"desktop"`                       | The folder of the Tauri project, beside `src/`.                                                |
| `identifier`        | `id`                              | The bundle identifier: reverse-DNS with letters, digits, `-` and `.` (no `_`), not ending in `.app`. |
| `window.width`      | `1280`                            | The window's width in pixels.                                                                  |
| `window.height`     | `720`                             | The window's height in pixels.                                                                 |
| `window.fullscreen` | `false`                           | Open the window full screen.                                                                   |
| `window.resizable`  | `true`                            | Let the user resize the window.                                                                |
| `window.title`      | `name`                            | The window's title.                                                                            |
| `bundle`            | per OS, see [Packages](#packages) | The packages to make: `app`, `dmg`, `msi`, `nsis`, `appimage`, `deb`, `rpm`.                   |
| `devCommand`        | `"vite --port 1420 --strictPort"` | The dev server `tvs run` starts in the config's folder; `false` if you start it yourself.      |
| `devUrl`            | `"http://localhost:1420"`         | The address of that dev server.                                                                |
| `tauri`             | `{}`                              | More `tauri.conf.json` settings, merged over the generated ones.                               |

In `desktop.tauri`, objects merge key by key and other values replace: `{ bundle: { category: "Video" } }` adds a field, while `app.windows` (a list) replaces the generated window.

## Run {#run}

`tvs run mac` (or `windows`, `linux`, or `desktop` for this computer's OS) runs `tauri dev`. Tauri starts `desktop.devCommand` in the app's folder, waits for `desktop.devUrl`, builds the Rust shell in debug mode the first time (about half a minute, then seconds) and opens the window on the dev server, which reloads on every change. There is no web build and no package first.

## Build {#build}

`tvs build mac` (or `windows`, `linux`, `desktop`):

<ol class="steps">
<li>runs the web build (<code>web.command</code>), unless <code>--skip-web</code>;</li>
<li>writes <code>tauri.conf.json</code>, and makes the icons when there are none;</li>
<li>runs <code>tauri build --bundles &lt;list&gt;</code> in <code>desktop/src-tauri</code>: a release build of the shell with the web build inside it;</li>
<li>copies the packages to <code>dist-tv/&lt;platform&gt;/</code> (<code>outDir</code>).</li>
</ol>

`tvs build all` builds Tizen, webOS and this computer's desktop platform with one web build, when the app has a Tauri project; it names the platforms it leaves out and why.

### Packages {#packages}

Each OS makes only its own packages. `tvs build` takes those of `desktop.bundle` that its OS makes and leaves the others to a build on their OS:

| Platform  | Packages it can make                          | Default            |
| --------- | --------------------------------------------- | ------------------ |
| `mac`     | `app` (a `.app`), `dmg`                       | `app`, `dmg`       |
| `windows` | `msi`, `nsis` (a setup `.exe`)                | `nsis`             |
| `linux`   | `appimage`, `deb`, `rpm`                      | `deb`, `appimage`  |

When `desktop.bundle` lists no package of this OS, `tvs` says which ones to add.

### No cross-building {#cross}

Tauri builds for the OS it runs on, so **each desktop platform builds only on its own OS**. `tvs build windows` on a Mac stops before it runs anything, and says to build on Windows; it also names the command for this machine (`tvs build mac`). Build the three OSes on three machines, or on CI runners of each OS.

## Tools {#tools}

`tvs doctor` checks what a desktop build needs on this OS, and says how to install what is missing. The other OSes show why they cannot build here.

| OS      | What `tvs doctor` checks                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------- |
| All     | `rustc` and `cargo` (on the `PATH`, in `RUSTC` and `CARGO`, or in `~/.cargo/bin`), and the Tauri CLI.                |
| macOS   | The Xcode Command Line Tools (`xcode-select -p`; install with `xcode-select --install`).                              |
| Windows | The MSVC C++ build tools (found with `vswhere`) and the WebView2 runtime (in the registry; Windows 11 ships it).       |
| Linux   | WebKitGTK 4.1 (`pkg-config --exists webkit2gtk-4.1`), with the packages to install on Debian, Ubuntu and Fedora.      |

- Install Rust with rustup, the Rust toolchain installer (on Windows, its MSVC toolchain), then open a new terminal.
- The Tauri CLI is the app's own: `node_modules/.bin/tauri`, from `@tauri-apps/cli` 2 in its devDependencies. A `tauri` on the `PATH` is used when the app has none.
- `cargo`'s folder goes first on the `PATH` the Tauri CLI runs with, so a Rust installed in `~/.cargo/bin` works even when the terminal's `PATH` lacks it.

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

## Native plugins {#plugins}

The plugins of `@tv-stack/native` that `plugins` in `tvs.config.ts` lists are built into the desktop apps too: `photos` saves to the user's Pictures or Movies folder, `pick` opens the system's open dialog, and `share` has no desktop sheet (`UNSUPPORTED`). `tvs` writes their lines in `Cargo.toml`, `src/plugins.rs` and `capabilities/tvs.json` on every desktop build and run. See [Native plugins](/cli/mobile#plugins).

## Signing {#signing}

Signing and notarizing use Tauri's own environment variables (`APPLE_SIGNING_IDENTITY` and the others it documents); `tvs` never asks for, reads or stores them. Without them the packages are unsigned: fine on your own machine, while users of a downloaded app see the OS's warning.

## The example {#example}

`examples/renderer-bench/desktop/` in the stack repository is the renderer bench as a desktop app: its unchanged `src/` in a Tauri window that opens the home screen of `@js-stack/renderer` (`tvstack.html`; Escape goes to the launcher with the other pages).

```bash
pnpm build
cd examples/renderer-bench
pnpm exec tvs run desktop
pnpm exec tvs build desktop
```

## Tested, and limits {#limits}

- Unit tests run every desktop command with the tools mocked: `tauri.conf.json`, the packages of each OS, the icons, `tauri dev`, `tvs init desktop`, and the doctor's checks on macOS, Windows and Linux.
- By hand on a Mac (Apple Silicon) with Rust 1.99 and `@tauri-apps/cli` 2.13.1: `tvs init desktop`, `tvs doctor`, `tvs build desktop` (a `.dmg` of the bench) and `tvs run desktop` (the window on the bench's dev server).
- Not tested yet on Windows and Linux machines: those builds are covered by the mocked tests only.
- No cross-building, no store upload and no auto-updater. `tvs install` is not offered for desktops: install from the package.
