---
title: Errors
description: MicroError and its codes, and how fallbacks and onError handle them.
order: 7
---

Every error is a `MicroError` with:

- `code`: one of the codes below,
- `app`: the mini app's name,
- `cause`: the original error, when there is one.

Messages name the mini app (`Mini app "news" ...`) and say what to do when there is something to do.

## Codes

| `code` | When |
| --- | --- |
| `NOT_REGISTERED` | `load`, `mount` or `update` named a mini app that was never registered. |
| `LOAD_FAILED` | The manifest, the remote entry or the exposed module did not load (network, 404, a throw while the module ran). |
| `INCOMPATIBLE` | The compat check refused it: a `MicroCompatError`, with `issues` (see [Compat rules](/stack/micro/compat)). |
| `INVALID_ENTRY` | The exposed module is not a mini app entry (no `mount` and no `component`), or the call needs the part it lacks. |
| `MOUNT_FAILED` | The entry's `mount` threw or rejected. |
| `NO_FEDERATION` | There is no federation instance to load through. |

## Handling them

```ts
const host = createMicroHost({
  apps: [{ name: "news", manifest, fallback: newsFallback }],
  // For every mini app without a fallback of its own.
  fallback: (error) =>
    error.code === "INCOMPATIBLE" ? updateTheAppScreen : undefined,
  // Every error, also the ones a fallback then covers.
  onError: (error) => report(error.code, error.app, error.message),
});

try {
  await host.mount("news", slot);
} catch (error) {
  // No plugin, no fallback gave an entry: a MicroError.
}
```

The order after a failed load: each plugin's `loadAppError`, then the mini app's `fallback`, then the host's `fallback`. A fallback returns an entry (`mount` and/or `component`), or `undefined` to keep the error. A failed load is not cached: the next `load` or `mount` tries again.

With `MiniApp`, an error that no fallback covers is thrown to the nearest `<Errored>`.

When `@tv-stack/hot-update` is in use, it has its own error class for the update side: see [Statuses and errors](/stack/hot-update/statuses).
