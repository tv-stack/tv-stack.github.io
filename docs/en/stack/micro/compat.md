---
title: Compat rules
description: When the host refuses a mini app because it needs newer shared singletons, checked before any of its code is fetched.
order: 6
---

When a mini app is loaded from its `mf-manifest.json`, the host compares the manifest's `shared` list with its own shared versions (`host.shared()`), before any code of the mini app is fetched. The check runs in the federation runtime's `loadRemoteSnapshot` hook: the manifest is parsed, no code is loaded yet.

## What is an issue

A dependency is an **issue** when all of these hold:

1. The host provides it (it is in the host's `shared`).
2. It is a singleton on either side (the mini app would run on the host's copy).
3. The mini app gives a `requiredVersion`, and the host's version is outside it.

Ranges understood: `^2.1.0` (at least 2.1.0 and below 3), `~2.0.1`, `>=2 <3`, `2.x`, and `a || b`.

Not issues:

- a dependency the host does not provide (the mini app loads its own copy),
- a non-singleton on both sides (each side gets a version that fits),
- a missing or `false` `requiredVersion`.

## What happens

With `compat: "error"` (the default) the load fails with a `MicroCompatError` (code `INCOMPATIBLE`):

```text
Mini app "news" needs newer shared dependencies than this host has:
  - solid-js: needs ^2.1.0, the host has 2.0.5
Update the host app, or build the mini app against the host's versions.
```

Its `issues` lists `{ name, required, host }` for each. The fallbacks run as for any failed load.

| `compat` | What it does |
| --- | --- |
| `"error"` | Refuse the mini app (default). |
| `"warn"` | Log the issues and load it anyway. |
| `"off"` | No check. |

## Checking in your own scripts

`checkShared(host, remote)` and `satisfies(version, range)` are exported for your own checks, in a deploy script for example: refuse to publish a mini app that the hosts in the field cannot run. `@tv-stack/hot-update` uses `checkShared` the same way before it downloads a release (see [Compat: what needs a store update](/stack/hot-update/channels#compat)).

A mini app registered with a `remoteEntry.js` URL (no manifest) is not checked.
