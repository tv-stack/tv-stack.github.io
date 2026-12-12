---
title: Limits
description: What hot-update does not do, and the costs it has on a TV.
order: 15
---

- **Mini apps only.** The shell (host page, federation runtime, shared singletons) is updated by the store; so are the app's config, CSP and permissions.
- **ES module releases only**, built with `base: "./"`, no module preload and one CSS file; no static import cycle between chunks (the CLI checks). See [Mini app build](/stack/hot-update/mini-app-build).
- **Memory**: each launch keeps the release's files as `blob:` URLs for the page's life, and hashes them all before they run (`verifyOnLaunch`).
- **One version per launch**: a new version runs after a reload (`applyNow()` or the next launch), never next to the old one.
- **The built-in version is trusted**: it comes with the store package. It is still checked against its signed manifest when crypto is there.
- **Device-side clocks are not used**: rollout and replay protection rely on hashes and `seq`, not the TV's time.
- **Store rules apply**: see [Store policies](/stack/hot-update/store-policies).
