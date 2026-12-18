---
title: "@tv-stack/nativescript"
description: Run a @js-stack/renderer app on Apple TV through NativeScript, from the same src/ as its web build, with the Siri Remote as key events.
order: 5
nav: "@tv-stack/nativescript"
source: https://github.com/tv-stack/stack
---

`@tv-stack/nativescript` runs a `@js-stack/renderer` app on **Apple TV** (tvOS). tvOS has no browser and no WebView, so the app runs in NativeScript instead: JavaScript on V8 inside a native app, with the renderer drawing WebGL1 into an `@nativescript/canvas` view. The app keeps one `src/`: the web build stays on Vite, and a small `nativescript/` project beside it builds the Apple TV app. Nothing in `src/` is written for it.

It is **experimental**: NativeScript's tvOS support ships on the `tvos` npm dist-tags only, and `@nativescript/canvas` has tvOS builds in its 3.0.0 alphas.

## What it gives you

- **The canvas**: the app's own `createRenderer()` gets the native `Canvas` view as its canvas.
- **Browser globals**: what the renderer and a browser app read that the canvas polyfill lacks: working `document` and `window` events, a `file:` `location` and `history` (hash routing works), `XMLHttpRequest` and `fetch` for the app's own files by relative URL. Image workers from `blob:` are refused, so the renderer decodes images on the main thread.
- **The Siri Remote**: arrows, Select, Menu and Play/Pause as `keydown` and `keyup` on `document`, a held arrow repeating like a keyboard. `@tv-stack/focus` and the app's key handlers work unchanged.
- **Background**: no frame runs while the app is in the background, and `document` becomes `hidden` with a `visibilitychange` event.
- **The build**: `withTvStack`, a helper for `@nativescript/webpack` that compiles `src/` as the web Vite build does (Solid JSX, aliases, `import.meta.env`, `public/`).

Nothing of this package goes into a web build: only the `nativescript/` project imports it.

## Versions {#versions}

| Package                         | Version          |
| ------------------------------- | ---------------- |
| `nativescript` (the `ns` CLI)   | `9.2.0-tvos.0`   |
| `@nativescript/core`            | `9.2.0-tvos.0`   |
| `@nativescript/tvos`            | `9.1.0`          |
| `@nativescript/webpack`         | `5.0.39-tvos.0`  |
| `@nativescript/canvas`          | `3.0.0-alpha.23` |
| `@nativescript/canvas-polyfill` | `3.0.0-alpha.23` |

`@nativescript/webpack` 5.0.39-tvos.0 needs `webpack` 5.111 or older: pin it with `overrides`, as below.

## The project {#project}

```text
my-app/
  src/                 the app, shared with the web build
  public/              its fonts and images
  vite.config.js       the web build
  nativescript/
    app/app.ts         the boot
    App_Resources/     Info.plist, build.xcconfig
    nativescript.config.ts
    webpack.config.js  withTvStack(...)
    package.json
    pnpm-workspace.yaml
```

The `nativescript/` folder is its own pnpm root, with flat `node_modules` (the NativeScript CLI finds plugins by walking them) and the canvas packages pinned to one alpha. Its `pnpm-workspace.yaml`:

```yaml
nodeLinker: hoisted
onlyBuiltDependencies:
  - "@nativescript/core"
  - "@nativescript/webpack"
  - nativescript
overrides:
  "@nativescript/canvas": 3.0.0-alpha.23
  "@nativescript/canvas-media": 3.0.0-alpha.23
  "@nativescript/canvas-svg": 3.0.0-alpha.23
  webpack: 5.111.0
```

Its `package.json` lists `@tv-stack/nativescript`, the packages of the table, `@solidjs/compiler` and the app's own runtime dependencies (`@js-stack/renderer`, `solid-js`, `@solidjs/universal`, whatever `src/` imports). `examples/renderer-bench/nativescript/` in the stack repository is a complete project around the renderer bench's unchanged `src/`.

## The boot {#boot}

```ts
// nativescript/app/app.ts
import { runTvApp } from "@tv-stack/nativescript/app";

runTvApp({ entry: () => import("../../src/main") });
```

`runTvApp` loads the canvas polyfill and the shims, starts NativeScript with one full-screen `Canvas` view, binds it as the canvas, reads the Siri Remote, then imports the entry. Import the entry with `import()`, as above: the globals must be in place before the app's modules run. Its options include `search` and `hash` (the `location` to start with), `menu`, `repeatDelay` and `repeatInterval`.

## The webpack config {#webpack}

```js
// nativescript/webpack.config.js
const webpack = require("@nativescript/webpack");
const { withTvStack } = require("@tv-stack/nativescript/webpack");

module.exports = (env) => {
  webpack.init(env);
  webpack.chainWebpack((config) => {
    withTvStack(config, {
      src: "../src",
      publicDir: "../public",
      alias: { "~": "../src" },
      stubs: ["shaka-player"],
    });
  });
  return webpack.resolveConfig();
};
```

`withTvStack` compiles `.tsx` and `.jsx` with the Solid compiler in universal mode for `@js-stack/renderer/solid`, resolves packages with the `browser` conditions (the base config targets Node, which would give Solid's server build), takes them from the project's own `node_modules` first (one copy of `solid-js`), defines `import.meta.env` as Vite does, copies `public/` into the app, and turns each package in `stubs` (one with no Apple TV build) into an empty module. It needs Node 22.12 or newer.

## The Siri Remote {#remote}

| Button     | `key`            | `keyCode` |
| ---------- | ---------------- | --------- |
| Arrows     | `ArrowUp`, ...   | 37 to 40  |
| Select     | `Enter`          | 13        |
| Menu       | `Backspace`      | 8         |
| Play/Pause | `MediaPlayPause` | 179       |

tvOS expects Menu on an app's first screen to go to the Home screen, and App Review checks it. By default (`menu: "unhandled"`) Menu goes to the system when no `keydown` listener called `preventDefault()`: the app's Back handler prevents the default only when it went back somewhere. `menu: "system"` always passes Menu to the system after the app saw it; `"app"` never does.

## Build and run {#run}

On a Mac with Xcode and its tvOS platform, from `nativescript/`:

```bash
pnpm install
LC_ALL=en_US.UTF-8 pnpm exec ns run tvos --emulator --no-hmr
```

`ns build tvos` builds without running. The CLI needs a UTF-8 locale for its Ruby tools. In the simulator, the Mac's arrows, Return and Escape are the remote's arrows, Select and Menu.

Without Xcode, the bundle alone:

```bash
pnpm exec webpack --config webpack.config.js --env tvos --env platform=tvos --env production
```

## What is tested and limits {#limits}

- Unit tests with NativeScript mocked: the shims, the canvas binding with the real renderer, the key events and `@tv-stack/focus` driven by them, the remote and the Menu modes on a fake UIKit, the background pause, the boot and the webpack helper.
- The renderer bench's unchanged `src/` is bundled by the real `@nativescript/webpack` with `withTvStack`.
- **Not run yet: a simulator or device build.** It needs Xcode.
- No `<video>`: there is no DOM. A player on Apple TV is a native view, not covered.
- Swipes on the touch surface are not read; navigation is by clicks of the remote.
- No web inspector: debug in the browser first, then with the console on the simulator.

The full reference (every option and piece) is the package's [README](https://github.com/tv-stack/stack/blob/main/packages/nativescript/README.md).
