---
title: Requests
description: fetchApi, the config of a request, the options, and how timeouts and cancellation work.
order: 2
---

`fetchApi(config, options?)` sends one request with the global `fetch` and resolves with the body, read as JSON by default.

```ts
import { fetchApi } from "@js-stack/api";

const users = await fetchApi<User[]>({
  baseUrl: "https://api.example.com",
  path: "/users",
  params: { page: 2, tag: ["new", "tv"] },
  timeout: 5000,
});
// GET https://api.example.com/users?page=2&tag=new&tag=tv
```

A JSON body, and a form:

```ts
await fetchApi({
  url: "/api/users",
  method: "POST",
  body: { name: "An" }, // sent as JSON
});

const form = new FormData();
form.append("avatar", file);
await fetchApi({ url: "/api/avatar", method: "PUT", body: form });
```

## The config {#config}

`ApiConfig`, the first argument:

| Field | What it is |
| --- | --- |
| `url` | The full URL, absolute or relative to the page. When set, `baseUrl` and `path` are not used. |
| `baseUrl` | The start of the URL. Overrides the client's `baseUrl`. |
| `path` | The path after `baseUrl`; one slash is kept between them. An absolute URL here is used as it is. |
| `method` | The HTTP method. Default `GET`. |
| `params` | The query string: values are encoded, `null` and `undefined` are left out, an array repeats the name. Added after a `?` already in the URL. |
| `body` | Plain objects, arrays, numbers, booleans and `null` go as JSON, with `Content-Type: application/json` unless you set one. Strings, `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer` and streams go as they are. |
| `headers` | Headers of this request, over the client's. |
| `timeout` | Milliseconds before the request is aborted (kind `timeout`). Over the client's; `0` turns it off. |
| `responseType` | `json` (default), `text`, `blob` or `raw` (the `Response` itself, body not read). |
| `auth` | `false` sends the request without the client's auth. |

With `responseType: "json"`, an empty body (a 204, for example) resolves `undefined`.

`buildUrl(config, baseUrl?)` gives the URL a config points at, query string included.

## Options {#options}

`ApiOptions`: the second argument of `fetchApi`, the options of `createApiClient`, and the second argument of a client's call.

| Option | What it is |
| --- | --- |
| `baseUrl` | The start of every URL whose config has no `url` and no `baseUrl`. |
| `fetch` | The `fetch` to use. Default: the global one. Called without a `this`, so a method of another object needs `.bind`. |
| `timeout` | Milliseconds before a request times out. Default `30000`; `0` means never. |
| `headers` | Headers of every request, or a function that returns them for each request. |
| `auth` | Auth for every request whose config does not say `auth: false` (see [Auth](/api/auth)). |
| `onError` | Called with every error before the request rejects with it. Not called for kind `abort`. |
| `signal` | An `AbortSignal` that cancels the request (kind `abort`). |

## Timeouts and cancellation {#timeouts}

The timeout covers the whole request: the response and the reading of its body (with `raw`, only until the response comes). The caller's `signal` and the timeout abort the same request; the timer and the listener on the signal are removed when the request ends, whatever the outcome.

```ts
const controller = new AbortController();
const { signal } = controller;
const search = fetchApi(
  { url: "/api/search", params: { q } },
  { signal },
);
// The user typed again:
controller.abort(); // search rejects with kind "abort"
```

A signal that is already aborted rejects at once, and `fetch` is not called.

<ol class="steps">
<li><div class="box"><b>Start</b><span>One <code>AbortController</code> per request; a timer for the timeout; a listener on your signal.</span></div></li>
<li><div class="box"><b>Send</b><span><code>fetch(url, { method, headers, body, signal })</code> with the controller's signal.</span></div></li>
<li><div class="box"><b>Read</b><span>The body as JSON, text or a blob; a status outside 200-299 reads the error body instead.</span></div></li>
<li><div class="box"><b>End</b><span>Resolve or reject with an <code>ApiError</code>; clear the timer and remove the listener.</span></div></li>
</ol>
