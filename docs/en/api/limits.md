---
title: Limits
description: What the package does not do today.
order: 8
---

- No retries other than the one after a refresh: use your query library's `retry`, or wrap the client.
- No upload or download progress: `fetch` has none. Use `responseType: "raw"` to read the body as a stream yourself.
- A `ReadableStream` body cannot be sent twice, so a request with one cannot be retried after a refresh.
- With `responseType: "raw"`, the timeout and the signal stop applying once the response has come.
- The `body` type of an `ApiError` (`ApiError<B>`) is not checked at run time.
- `@tanstack/solid-query` 6 is a release candidate today; the peer range follows it.
