---
title: Mini app
description: Write a mini app's entry with defineMiniApp, and deploy it so any host can load it.
order: 3
---

A mini app exposes one module, `./entry`, whose default export is its entry:

```tsx
// src/entry.tsx
import { render } from "@solidjs/web";
import { defineMiniApp } from "@tv-stack/micro/remote";
import { News } from "./News";

export default defineMiniApp<{ city?: string }>({
  meta: { name: "news", version: "1.4.0", title: "News" },
  // For a Solid host: rendered by MiniApp inside the host's tree.
  component: News,
  // For any host: draw into the target the host gives, return how to undo it.
  mount(target, { props }) {
    return render(() => <News city={props.city} />, target as HTMLElement);
  },
});
```

## The entry

The entry needs `mount`, `component`, or both:

- `meta`: `name` (required), `version`, `title`, and any field of your own.
- `mount(target, { props, name })`: draws into `target` (a DOM element, a renderer node: whatever the host passes) and returns an `unmount` function, or a promise of one. The host calls it from `host.mount`.
- `component`: a component of the host's framework. `MiniApp` from `@tv-stack/micro/solid` renders it.

A host that calls the part an entry lacks gets an `INVALID_ENTRY` error (see [Errors](/stack/micro/errors)).

`defineMiniApp` returns the entry as it is; its job is the type check. It costs about 130 bytes and pulls in nothing of the host side.

## Build

Build the mini app with the [build preset](/stack/micro/build-preset), exposing `./entry`:

```js
// vite.config.js of a mini app
export default defineConfig({
  base: "https://cdn.example.com/news/1.4.0/",
  plugins: [
    microFederation({
      name: "news",
      exposes: { "./entry": "./src/entry.tsx" },
    }),
  ],
});
```

A mini app that is updated with [`@tv-stack/hot-update`](/stack/hot-update/mini-app-build) is built with `base: "./"` and two more settings instead.

## Deploying {#deploying}

- Build it with the preset and upload `dist/` to any static host. Give the host the URL of `mf-manifest.json`.
- Set Vite's `base` to the absolute URL the files are served from (`https://cdn.example.com/news/1.4.0/`), so its chunks load from there and not from the host's origin.
- Serve it with CORS (`Access-Control-Allow-Origin`) when the host runs on another origin. A TV app's packaged host is usually on `file://` or a custom scheme (it sends `Origin: null`), so allow that origin too.
- One folder per version (`/news/1.4.0/`) lets the host switch versions with `update` and keeps old versions available to hosts that still use them.

## Shared dependencies

The mini app runs on the host's copy of every shared singleton (`solid-js`, `@solidjs/web`, the renderer, `@tvui-kit/*`). Build it against versions the host has: a mini app whose `requiredVersion` the host's version does not meet is refused (see [Compat rules](/stack/micro/compat)). A dependency the host does not share is bundled with the mini app.
