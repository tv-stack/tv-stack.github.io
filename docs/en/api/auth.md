---
title: Auth
description: createAuth sends a token with each request and, on a 401, refreshes it once for every request that failed, then retries each once.
order: 5
---

`createAuth(options)` from `@js-stack/api/auth` makes the `auth` of a client. Your app keeps the tokens where it wants (memory, `localStorage`, a secure store); auth only asks for them.

```ts
import { createApiClient } from "@js-stack/api";
import { createAuth } from "@js-stack/api/auth";

const auth = createAuth({
  getToken: () => localStorage.getItem("token"),
  refreshToken: async () => {
    const res = await api<{ token: string }>({
      path: "/auth/refresh",
      method: "POST",
      body: { refresh: localStorage.getItem("refresh") },
      auth: false, // the refresh call itself: no auth
    });
    localStorage.setItem("token", res.token);
  },
  onAuthError: () => logout(),
});

export const api = createApiClient({
  baseUrl: "https://api.example.com",
  auth,
});
```

## What happens on a 401 {#refresh}

<ol class="steps">
<li><div class="box"><b>Send</b><span>Each request reads <code>getToken()</code> and sends <code>Authorization: Bearer &lt;token&gt;</code> (no header when there is no token).</span></div></li>
<li><div class="box"><b>One refresh</b><span>A request that gets a 401 asks for a refresh. While one is in flight, every other 401 waits for that same one: <code>refreshToken</code> is called once, however many requests failed together.</span></div></li>
<li><div class="box"><b>Retry once</b><span>When it worked, each waiting request is sent again with the new token, once. A second 401 rejects.</span></div></li>
<li><div class="box"><b>Or log out</b><span>When it failed (rejected, or resolved <code>false</code>), <code>onAuthError</code> is called once and every waiting request rejects with its 401 <code>ApiError</code>.</span></div></li>
</ol>

Two more rules keep the number of requests down:

- A request that starts while a refresh is in flight waits for it, then goes out with the new token.
- A 401 that comes after another request already refreshed the token is sent again with the new token, without another refresh.

## The refresh request {#refresh-request}

The refresh request must not wait for itself. Send it with `auth: false`, or through a client without auth. A request that `refreshToken` starts synchronously (before its first `await`) is recognised and never triggers another refresh, but a request it starts later is not.

## Options {#options}

| Option | What it is |
| --- | --- |
| `getToken` | Returns the current token (or a promise of it). `null`, `undefined` or `""`: no header. |
| `refreshToken` | Gets a new token and stores it where `getToken` reads it. Reject or resolve `false` when it fails. |
| `onAuthError` | Called once per failed refresh, with its error: log the user out here. |
| `scheme` | The word before the token. Default `Bearer`; `""` sends the token alone. |
| `header` | The header. Default `Authorization`. |
| `headers` | `(token) => headers`, for any other scheme. Replaces `scheme` and `header`. |
| `isAuthError` | Which errors mean the token is not valid. Default: kind `http` with status 401. |

Without `refreshToken`, a 401 calls `onAuthError` and rejects.

The object also has `refresh()`, which refreshes now (or joins the refresh in flight) and resolves `true` or `false`.

## Other schemes {#schemes}

```ts
// Authorization: Token abc
createAuth({ getToken, scheme: "Token" });

// X-Auth: abc
createAuth({ getToken, scheme: "", header: "X-Auth" });

// Any headers
createAuth({
  getToken,
  headers: (token) => ({ "X-Api-Key": token, "X-Device": id }),
});

// The server says 419 for an expired session
const isAuthError = (e: ApiError) => e.status === 419;
createAuth({ getToken, refreshToken, isAuthError });
```

## Your own auth {#custom}

Any object with a `run(send)` method can be a client's `auth` (the `ApiAuth` type): `run` calls `send(headers)` to send the request with those headers, and may call it again.

```ts
const signed: ApiAuth = {
  run: (send) => send({ "X-Signature": sign(Date.now()) }),
};
const api = createApiClient({ auth: signed });
```
