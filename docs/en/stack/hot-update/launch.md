---
title: Choosing the version at launch
description: How each launch picks the built-in, pending, active or last good version, and when a version is rolled back.
order: 7
---

At each launch, before the mini app loads, `decideLaunch` (exported and pure) picks what runs:

<ol class="steps">
<li><div class="box"><b>Kill switch on</b><span>(seen in the last manifest): the built-in version.</span></div></li>
<li><div class="box"><b>A pending version</b><span>(downloaded in an earlier launch) becomes the active one, with 0 failed starts.</span></div></li>
<li><div class="box"><b>The active version failed</b><span>it missed its <code>readyTimeout</code> in the last launch, or was launched <code>maxFailedStarts</code> times (2) in a row without <code>markReady()</code>: the app crashed, hung or was closed before it worked. It is marked bad, and the last good version runs if it is still stored, else the built-in one.</span></div></li>
<li><div class="box"><b>Otherwise</b><span>the active stored version, or the built-in copy when nothing is stored. The launch of a stored version is counted until <code>markReady()</code>.</span></div></li>
</ol>

At load, the stored version's manifest signature and every file's SHA-256 are checked again (`verifyOnLaunch`, on by default). If that fails (a corrupted store), the version is marked bad and the built-in copy runs in the same launch.

## Bad versions

A version marked bad is never activated or downloaded again on that device (a later check reports `rejected`). Publish a fixed build under a new version.

## What `launch()` says

`updates.launch()` (and the promise of `start()`) gives what runs now:

```ts
interface Launch {
  version: string;
  source: "builtin" | "stored";
  // Set when this launch went back from a stored version: which one and why
  // (to is null when the built-in copy runs).
  rolledBack?: {
    from: string;
    to: string | null;
    reason: "not-ready" | "failed-starts" | "load-failed" | "killed";
  };
  // Set when a downloaded version became active at this launch.
  applied?: string;
}
```

## The ready timer

A stored version has `readyTimeout` milliseconds (default 30000) to call `markReady()`. When it misses it, the status becomes `not-ready` and the next launch rolls back. `readyTimeout: 0` turns the timer off; `maxFailedStarts` still catches a version that never gets that far.

## Timeline of an update

| Launch | Runs | Meanwhile |
| --- | --- | --- |
| 1 | built-in 1.0.0 | 2.0.0 is downloaded and verified: `ready` |
| 2 | 2.0.0 (pending → active) | it calls `markReady()`: 2.0.0 is the last good version |
| 3 | 2.0.0 | 2.1.0 is downloaded |
| 4 | 2.1.0 | it never calls `markReady()`: `not-ready` |
| 5 | 2.0.0 (rolled back from 2.1.0) | 2.1.0 is bad: `rejected` if the channel still points at it |
