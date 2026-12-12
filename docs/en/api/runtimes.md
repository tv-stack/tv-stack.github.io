---
title: Runtimes
description: Where the package runs (browsers, Node, Deno, Bun, workers, old TV engines) and how another framework fits in.
order: 7
---

## Any JavaScript runtime {#runtimes}

The core and `@js-stack/api/auth` use only `fetch`, `AbortController`, `Response`, `setTimeout` and `encodeURIComponent`: browsers, Node 18 and later, Deno, Bun and web workers have them all. The tests run them on Node's own `fetch` against a real HTTP server, and on a fake `fetch`.

## Old TV engines {#old-engines}

The built files run on Chromium 68 (webOS and Tizen TVs): the build lowers newer syntax, and the code calls no built-in newer than Chromium 68 (`pnpm legacy` checks both). `fetch` with `AbortController` is in Chromium 66 and later.

`@tanstack/solid-query` and its `@tanstack/query-core` ship newer syntax (`?.`, `??`): an app for old engines builds them with its own target (the [TV preset](/micro/old-engines) of `@js-stack/micro/vite`, `preset: "tv"`, does).

## Other frameworks {#frameworks}

The core knows nothing of any framework. An integration calls a client with the signal its library gives and keys the cache by `apiQueryKey`, as `@js-stack/api/solid` does. Without one, the same works by hand with any query library whose query function gets a signal:

```ts
const config = { path: `/users/${id}` };
const options = {
  queryKey: [config.path, { method: "GET" }],
  queryFn: ({ signal }) => api(config, { signal }),
};
```

A new integration is a new subpath next to `./solid`; the core and `./auth` stay as they are.
