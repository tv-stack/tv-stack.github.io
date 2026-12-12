---
title: Nền tảng
description: CSP và config mà gói trên store cần trên Samsung Tizen, LG webOS và Android TV, kèm các template.
order: 11
---

Gói trên store phải đi kèm các thiết lập cho phép nó với tới CDN và chạy module `blob:`. Chúng không thể đổi bằng một bản cập nhật nóng. Các template nằm trong [thư mục `templates/`](https://github.com/tv-stack/stack/tree/main/packages/hot-update/templates) của package.

## Content-Security-Policy

`hot-update csp --cdn https://cdn.example.com --html dist/index.html` in ra policy, với một hash cho mỗi inline script trên trang của shell (các polyfill legacy mà `preset: "tv"` của `@js-stack/micro/vite` thêm vào):

```text
default-src 'self'; script-src 'self' blob: 'sha256-…'; style-src 'self' 'unsafe-inline' blob:;
img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob:;
connect-src 'self' https://cdn.example.com
```

| Directive | Lý do |
| --- | --- |
| `script-src blob:` | các module đã kiểm tra chạy từ URL `blob:` |
| `style-src`, `img-src`, `font-src`, `media-src` `blob:` | CSS, ảnh, font và media của bản phát hành, cũng từ URL `blob:` |
| `connect-src <cdn>` | manifest và file được tải từ CDN |
| `'sha256-…'` | các inline script của shell, như các polyfill legacy |

Ví dụ trong repository chạy bản có sẵn và một phiên bản đã lưu dưới policy này mà không có vi phạm nào.

## Samsung Tizen

`templates/tizen/config.xml`:

- quyền `http://tizen.org/privilege/internet`,
- `<access origin="https://cdn.example.com">` cho CDN,
- policy ở trên trong `<tizen:content-security-policy>`.

```xml
<tizen:privilege name="http://tizen.org/privilege/internet"/>
<access origin="https://cdn.example.com" subdomains="false"/>
<tizen:content-security-policy>default-src 'self'; script-src 'self' blob:; …; connect-src 'self' https://cdn.example.com</tizen:content-security-policy>
```

Shell và bản có sẵn được đọc từ gói qua `file:` (hot-update đọc URL `file:` bằng `XMLHttpRequest`). Đọc [Chính sách của store](/hot-update/store-policies) trước khi nộp.

## LG webOS

`templates/webos/appinfo.json` (ứng dụng `"type": "web"`) và `templates/webos/csp-meta.html`: webOS không có thiết lập CSP trong `appinfo.json`, nên policy là một thẻ `<meta http-equiv>` đặt đầu tiên trong `index.html` của shell:

```html
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; script-src 'self' blob:; …; connect-src 'self' https://cdn.example.com"
/>
```

## Android TV (WebView)

`templates/android/HotUpdateWebView.kt`: phục vụ shell từ asset của APK bằng `WebViewAssetLoader` trên `https://appassets.androidplatform.net` (một secure context, nên `crypto.subtle` chạy được), bật JavaScript và DOM storage, tắt truy cập file, không bao giờ cho mixed content.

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

`templates/android/network_security_config.xml` chỉ cho phép HTTPS tới CDN. Thêm quyền `INTERNET`. CSP là cùng thẻ `<meta>` đó trong `index.html` của shell.
