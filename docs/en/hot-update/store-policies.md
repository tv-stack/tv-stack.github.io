---
title: Store policies
description: What the Samsung, LG and Google Play stores say about apps that download code, as their policies read at the time of writing.
order: 12
---

Check the current rules of each store before you rely on hot updates. These are the points that matter, as their policies read at the time of writing.

## Samsung (Tizen)

Samsung generally does not accept **hosted apps** (apps that download their code at runtime) in its store, except in special cases agreed with the **Samsung Content Manager** for your account. Tizen device APIs are not available to hosted apps. Talk to Samsung before you plan on hot updates for a Tizen app; the built-in copy keeps the app working when they are off.

## LG (webOS)

LG has an official **hosted web app** type, where the app's web content comes from a server; packaged apps with downloaded code fall under its review rules too.

## Google Play (Android TV)

Google Play allows an app to download **JavaScript that runs in a WebView**; it does not allow downloading **native code** (dex, `.so`) or updating the APK itself outside Play. hot-update only ever runs JavaScript, CSS and assets in the WebView.

## Turning updates off

Updates are a choice of the shell, not of the mini app: a store build that should not update can leave the plugin out, or point it at a channel that never moves, and the built-in copy runs as in any packaged app.
