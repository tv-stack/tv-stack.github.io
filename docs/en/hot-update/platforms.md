---
title: Platforms
description: The CSP and the config the store package needs on Samsung Tizen, LG webOS and Android TV, with the templates.
order: 11
---

The store package must ship with settings that let it reach the CDN and run `blob:` modules. They cannot be changed by a hot update. Templates are in the package's [`templates/` folder](https://github.com/tv-stack/stack/tree/main/packages/hot-update/templates).

## The Content-Security-Policy

`hot-update csp --cdn https://cdn.example.com --html dist/index.html` prints the policy, with a hash for each inline script of the shell's page (the legacy polyfills that `preset: "tv"` of `@js-stack/micro/vite` adds):

```text
default-src 'self'; script-src 'self' blob: 'sha256-…'; style-src 'self' 'unsafe-inline' blob:;
img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob:;
connect-src 'self' https://cdn.example.com
```

| Directive | Why |
| --- | --- |
| `script-src blob:` | verified modules run from `blob:` URLs |
| `style-src`, `img-src`, `font-src`, `media-src` `blob:` | the release's CSS, images, fonts and media, also from `blob:` URLs |
| `connect-src <cdn>` | the manifests and files are fetched from the CDN |
| `'sha256-…'` | the shell's inline scripts, such as the legacy polyfills |

The repository's example runs the built-in copy and a stored version under this policy with no violation.

## Samsung Tizen

`templates/tizen/config.xml`:

- the `http://tizen.org/privilege/internet` privilege,
- `<access origin="https://cdn.example.com">` for the CDN,
- the policy above in `<tizen:content-security-policy>`.

```xml
<tizen:privilege name="http://tizen.org/privilege/internet"/>
<access origin="https://cdn.example.com" subdomains="false"/>
<tizen:content-security-policy>default-src 'self'; script-src 'self' blob:; …; connect-src 'self' https://cdn.example.com</tizen:content-security-policy>
```

The shell and the built-in copy are read from the package over `file:` (hot-update reads `file:` URLs with `XMLHttpRequest`). Read [Store policies](/hot-update/store-policies) before you submit.

## LG webOS

`templates/webos/appinfo.json` (a `"type": "web"` app) and `templates/webos/csp-meta.html`: webOS has no CSP setting in `appinfo.json`, so the policy is a `<meta http-equiv>` tag first in the shell's `index.html`:

```html
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self' blob:; …; connect-src 'self' https://cdn.example.com"
/>
```

## Android TV (WebView)

`templates/android/HotUpdateWebView.kt`: serve the shell from the APK's assets with `WebViewAssetLoader` on `https://appassets.androidplatform.net` (a secure context, so `crypto.subtle` works), with JavaScript and DOM storage on, file access off, mixed content never.

```kotlin
val assets = WebViewAssetLoader.Builder()
    .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
    .build()
webView.settings.apply {
    javaScriptEnabled = true
    domStorageEnabled = true
    allowFileAccess = false
    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
}
webView.loadUrl("https://appassets.androidplatform.net/www/index.html")
```

`templates/android/network_security_config.xml` allows HTTPS only to the CDN. Add the `INTERNET` permission. The CSP is the same `<meta>` tag in the shell's `index.html`.
