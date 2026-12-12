---
title: Clients
description: createApiClient keeps a base URL, headers, a timeout, auth and an error hook for many requests.
order: 3
---

A client is `fetchApi` with options applied to every call. A call's own options override them; the `headers` of both are merged, the call's winning.

```ts
import { createApiClient } from "@js-stack/api";

export const api = createApiClient({
  baseUrl: "https://api.example.com/v1",
  timeout: 10000,
  headers: () => ({ "Accept-Language": currentLanguage() }),
  onError: (error) => log(error.kind, error.status, error.url),
});

const user = await api<User>({ path: "/users/42" });
const page = await api<User[]>(
  { path: "/users", params: { page: 2 } },
  { timeout: 3000 },
);
```

The options are those of [`fetchApi`](/api/requests#options). `headers` can be a function, called for each request, for values that change (a language, a device id).

`fetchApi` is the client with no options: use it directly when one request needs nothing shared.

## Your own fetch {#fetch}

Pass `fetch` to send through something else: a test double, a platform's fetch, a logging wrapper.

```ts
const api = createApiClient({
  fetch: (url, init) => {
    console.log(init.method, url);
    return fetch(url, init);
  },
});
```

It is called as a plain function, without a `this`. Bind a method of another object first (`other.fetch.bind(other)`).

## onError {#on-error}

`onError` sees every error once, before the request rejects with it: a good place to log or to show a message. It does not see:

- kind `abort`: the caller cancelled on purpose;
- a 401 that [auth](/api/auth) recovered with a refresh: only the final result counts.
