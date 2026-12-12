---
title: Storage
description: Why versions are kept in IndexedDB, how files are shared and cleaned up, and how much room a TV gives.
order: 10
---

Versions are kept in **IndexedDB**: one database, `tv-stack-hot-update`, with files stored by SHA-256, so versions share their common files.

| Store | Holds |
| --- | --- |
| `state` | which version is active, pending, last good, bad; failed starts; the last `seq` per channel; the device id |
| `releases` | each stored version's signed manifest |
| `files` | every file's bytes, by SHA-256 |

## Not Cache Storage, not a service worker

- webOS clears Cache Storage and service worker registrations when an app is closed; IndexedDB stays.
- Packaged Tizen apps run from `file:` URLs, where service workers cannot be registered.

## Cleanup

After `markReady()` and after each download, versions that are not active, pending or last good are deleted, then files no stored version uses.

## Room

A TV usually has some tens of MB for an app's storage; keep releases small (a mini app is often a few hundred KB). When IndexedDB is missing, full or broken, updates are off (`STORE_FAILED`) and the built-in copy runs.

## Your own store

`store` takes any `HotStore`; the default is `indexedDbStore()`. The repository's tests use `fake-indexeddb`.
