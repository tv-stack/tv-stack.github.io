---
title: "@js-stack/api"
description: A small HTTP client on fetch for any JavaScript project, with timeouts, cancellation, one error type, opt-in auth and opt-in framework hooks.
order: 3
nav: "@js-stack/api"
source: https://github.com/tv-stack/stack
---

`@js-stack/api` sends HTTP requests with `fetch`. It works in any JavaScript project: browsers (TV engines from Chromium 68 included), Node 18 and later, Deno, Bun and web workers. It needs no framework and has no dependencies.

## What it gives you

- **One config object per request**: `url` or `baseUrl` and `path`, `method`, `params`, `body`, `headers`, `timeout`, `responseType`. See [Requests](/api/requests).
- **Timeouts and cancellation**: every request has a timeout, and an `AbortSignal` you pass cancels it. Timers and listeners are cleared on every path. See [Timeouts and cancellation](/api/requests#timeouts).
- **One error type**: every failure rejects with an `ApiError` whose `kind` is `timeout`, `network`, `http`, `abort` or `parse`. See [Errors](/api/errors).
- **Clients**: `createApiClient` keeps a base URL, headers, a timeout, auth and an error hook for many requests; your own `fetch` can be passed in. See [Clients](/api/clients).
- **Auth, opt-in** (`@js-stack/api/auth`): a token in a header, and on a 401 one shared refresh for every request that failed, then one retry each. See [Auth](/api/auth).
- **Framework hooks, opt-in**: `@js-stack/api/solid` has `useFetchData` and `useMutateData` on `@tanstack/solid-query`. See [Solid](/api/solid).

## In plain JavaScript

```js
import { createApiClient, isApiError } from "@js-stack/api";

const api = createApiClient({
  baseUrl: "https://api.example.com/v1",
  timeout: 10000,
});

try {
  const user = await api({ path: "/users/42" });
  console.log(user.name);
} catch (error) {
  if (isApiError(error, "http")) console.log(error.status, error.body);
  else throw error;
}
```

## In TypeScript

The data and the body of an error response can have types:

```ts
import { fetchApi, isApiError } from "@js-stack/api";

interface User {
  id: number;
  name: string;
}

try {
  const users = await fetchApi<User[]>({
    url: "https://api.example.com/users",
    params: { page: 2 },
  });
} catch (error) {
  if (isApiError<{ message: string }>(error, "http")) {
    console.log(error.body?.message);
  }
}
```

## Install {#install}

```bash
pnpm add @js-stack/api
```

That is all the core and `@js-stack/api/auth` need. For the Solid hooks, also:

```bash
pnpm add solid-js @solidjs/web @tanstack/solid-query@^6.0.0-rc.6
```

`solid-js` and `@tanstack/solid-query` are optional peer dependencies: installing the package never pulls them in.

## Entry points and sizes

Each optional part is its own subpath, so an app pays only for what it imports:

| Import | What it has | Size (min+gzip) |
| --- | --- | --- |
| `@js-stack/api` | `fetchApi`, `createApiClient`, `ApiError` | about 1.7 KB |
| `@js-stack/api/auth` | `createAuth` | about 0.5 KB more |
| `@js-stack/api/solid` | `useFetchData`, `useMutateData` | about 0.3 KB more, without solid-query |

`pnpm size` in the stack repository measures these numbers.
