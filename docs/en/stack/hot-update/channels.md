---
title: Channels, rollout and kill switch
description: The signed channel manifest, staged rollouts, the kill switch, and the compat check that decides when a store update is needed.
order: 6
---

Each channel is one signed file, `<url><channel>.json`. Its payload is the release (version, files, `minShell`, shared dependencies) plus:

| Field | Meaning |
| --- | --- |
| `channel` | The channel it is for. A device refuses a manifest of another channel (it cannot be copied from `beta.json` to `production.json`). |
| `seq` | Grows with each publish (the CLI uses the time in ms). A device refuses one lower than it saw: an old signed manifest cannot be replayed. |
| `rollout` | Percent of devices (0 to 100, two decimals). A device's bucket is a hash of its id, the app and the version: raising the percent only adds devices. |
| `killSwitch` | `true`: devices stop updating and run the built-in version from their next launch, until a manifest without it is published. |

The signed payload is the whole channel manifest, so every field a device trusts is covered by the signature.

## Channels

A device follows one channel (the `channel` option, default `"production"`). Let your app pick it: a settings screen, or a list of beta device ids. Publish a version on `beta` first, then promote it:

```bash
pnpm exec hot-update publish --out release/news --channel beta --version 1.5.0
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --rollout 10
```

## Staged rollout

`--rollout 10` publishes the version to about 10% of the devices on the channel. Each device's bucket comes from a hash of its `deviceId` (by default a random id made once and stored), the app and the version, so the same devices stay in as the percent grows, and a device does not need the TV's clock. A device outside the rollout reports `not-in-rollout` and keeps its version.

## Kill switch

```bash
pnpm exec hot-update publish --out release/news --channel production --version 1.5.0 --kill-switch
```

Devices that see it stop updating and run the built-in copy from their next launch (status `killed`), until a manifest without it is published.

Pointing a channel at the built-in version's number sends devices back to the built-in copy without the kill switch.

## Compat: what needs a store update {#compat}

Before downloading, a release is checked against the shell:

- `minShell` (the CLI's `--min-shell`): the shell's `shellVersion` must be at least this.
- `shared`: the shared dependencies the mini app was built against (from its `mf-manifest.json`), checked with the rules of `@tv-stack/micro` (`checkShared`, see [Compat rules](/stack/micro/compat)): a singleton the shell provides must be in the mini app's `requiredVersion`.

When either fails, the status is `needs-store-update` with the reason, nothing is downloaded, and the current version stays. The micro host's own compat check still runs at load.
