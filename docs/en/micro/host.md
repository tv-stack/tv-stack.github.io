---
title: Host
description: Create the host, register mini apps, load and mount them, and render them in a Solid tree.
order: 2
---

The host is the app's shell (on a TV, the app installed from the store). It is built with no remotes: it registers mini apps at runtime, by name and manifest URL.

```ts
import { createMicroHost } from "@js-stack/micro";

const host = createMicroHost({
  apps: [
    {
      name: "news",
      manifest: "https://cdn.example.com/news/1.4.0/mf-manifest.json",
    },
  ],
  fallback: (error) => ({
    mount(target) {
      (target as HTMLElement).textContent =
        `News is not available (${error.code}).`;
    },
  }),
  onError: (error) => report(error.code, error.app, error.message),
});

const news = await host.mount("news", document.getElementById("slot"), {
  city: "Hanoi",
});
// later
news.unmount();
```

## `createMicroHost(options)` {#create-micro-host}

| Option | Type | What it does |
| --- | --- | --- |
| `apps` | `MiniAppConfig[]` | Mini apps to register now. |
| `fallback` | `(error: MicroError) => MiniAppEntry \| undefined` | The entry to use when a mini app has no fallback of its own and fails to load or is refused. Return `undefined` to keep the error. |
| `onError` | `(error: MicroError) => void` | Called with every load or mount error, also when a fallback then takes over. |
| `plugins` | `MicroPlugin[]` | Host hooks and federation runtime hooks (see [Plugin hooks](/micro/plugin-hooks)). |
| `compat` | `"error" \| "warn" \| "off"` | What to do with a mini app that needs newer shared singletons. Default `"error"`: refuse it. `"warn"` logs the issues and loads it. |
| `shared` | `Record<string, string \| HostShared>` | The host's shared versions, by package. Default: read from the federation instance (the `shared` of the host's build). Set it to override one. |
| `federation` | instance or `() => instance` | The federation instance to load through. Default: the one the build plugin created (`getInstance()`), read at first use; if there is none, a new instance named `name`. |
| `name` | `string` | Name of the instance created when there is none. Default `"host"`. |

### `MiniAppConfig`

| Field | What it is |
| --- | --- |
| `name` | The mini app's federation name (`name` in its build config). |
| `manifest` | URL of its `mf-manifest.json` (recommended: the compat check reads it) or of its `remoteEntry.js` (no compat check then). |
| `expose` | The exposed module to load. Default `"./entry"`. |
| `fallback` | Used instead of the host's `fallback` for this mini app. |

## The host object

| Member | What it does |
| --- | --- |
| `register(app \| apps)` | Registers mini apps. Registering a name again replaces it and drops what was loaded of it. |
| `update(name, manifest)` | Points a registered mini app at another manifest (another version). The next `load` or `mount` fetches it. What is mounted now stays until it is unmounted. |
| `get(name)`, `apps()` | The registered mini apps. |
| `load(name)` | Checks the shared versions, loads the code and resolves with the entry. A loaded entry is kept until `update` or `register` replaces it; a failed load is not kept, so the next call tries again. |
| `mount(name, target, props?)` | `load`, then the entry's `mount(target, { props, name })`. Resolves with `{ entry, unmount }`. `unmount` is safe to call twice. |
| `use(...plugins)` | Adds plugins; their federation hooks are registered on the instance at once. |
| `shared()` | The shared versions the compat check compares against. |
| `federation` | The federation instance. |

## When a load fails

The host tries, in order:

1. each plugin's `loadAppError` (see [Plugin hooks](/micro/plugin-hooks)),
2. the mini app's `fallback`,
3. the host's `fallback`.

The first that gives an entry wins; if none does, the promise rejects with the `MicroError` (see [Errors](/micro/errors)). `onError` is called either way.

## Switching versions

`host.update(name, manifest)` points a mini app at another version; the next `load` or `mount` fetches it. Keep one folder per version on the CDN (`/news/1.4.0/`) so that hosts still on an older version keep working. The old version's code stays in memory until the page reloads (see [Limits](/micro/limits)).

## Solid: `MiniApp` {#solid-miniapp}

`@js-stack/micro/solid` renders a mini app's `component` inside the host's own Solid tree, so it shares the host's owner, context and renderer:

```tsx
import { Errored, Loading } from "solid-js";
import { MiniApp } from "@js-stack/micro/solid";

<Errored fallback={(err) => <p>{String(err())}</p>}>
  <Loading fallback={<p>Loading…</p>}>
    <MiniApp host={host} name={current()} props={{ city: "Hanoi" }} />
  </Loading>
</Errored>;
```

- `name` is reactive: a change loads and shows the other mini app.
- `props` is passed to the component as it is, when it is created: pass getters or signals in it for values that change.
- Loading is async: `<Loading>` shows its fallback until the code is in. A load that fails with no fallback entry throws to the nearest `<Errored>`.
- It works with any Solid renderer (the DOM, or a TV renderer such as `@solidtv/solid`) as long as the renderer package is a shared singleton too: the mini app's JSX must compile for the host's renderer.

## Deploying the host

The host's own build uses the [build preset](/micro/build-preset) with only a `name`. It has no `remotes`: every mini app comes from `register` or `apps` at runtime. Because mini apps are fetched across origins, serve them with CORS for the host's origin (see [Mini app](/micro/mini-app#deploying)).
