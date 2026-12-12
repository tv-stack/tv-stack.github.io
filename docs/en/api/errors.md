---
title: Errors
description: ApiError, its five kinds and its fields, and how to branch on them.
order: 4
---

Every failed request rejects with an `ApiError`.

## Kinds {#kinds}

| `kind` | When |
| --- | --- |
| `timeout` | No complete response within the timeout. The request was aborted. |
| `network` | `fetch` failed: no connection, DNS, CORS, or the connection dropped while the body was read. |
| `http` | The status is outside 200-299. `status` and `body` say what the server answered. |
| `abort` | The caller's `signal` aborted the request. |
| `parse` | `responseType` is `json` and the body is not valid JSON. `body` holds the text. |

The kind of an abort comes from why the request was aborted (its timeout or your signal), not from the error `fetch` throws, so it is the same in every runtime.

## Fields {#fields}

| Field | What it is |
| --- | --- |
| `kind` | One of the kinds above. |
| `status` | The HTTP status, when a response came (`http`, `parse`). |
| `body` | The response body: parsed JSON when the response says JSON, else text. |
| `response` | The `Response`, when one came. Its body has been read. |
| `method` | The request's method. |
| `url` | The request's URL, query string included. |
| `cause` | The original error (from `fetch` or `JSON.parse`), when there is one. |
| `message` | A sentence that names the request, e.g. `Request GET /users/9 failed with HTTP 404.` |

## Branching on them {#branching}

`isApiError(error, kind?)` checks for one, of a kind if given. Both it and `ApiError` take a type for the body (`ApiError<{ message: string }>`); nothing checks that type at run time.

```ts
import { isApiError } from "@js-stack/api";

try {
  await api({ path: "/orders", method: "POST", body: order });
} catch (error) {
  if (isApiError<{ message: string }>(error, "http")) {
    const text = error.body?.message;
    show(error.status === 409 ? "Already ordered" : text);
  } else if (isApiError(error, "timeout")) {
    show("The server is slow, try again.");
  } else {
    throw error;
  }
}
```
