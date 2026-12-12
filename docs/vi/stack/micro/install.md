---
title: Cài đặt
description: Các package mà host và mini app cần, và peer nào là tuỳ chọn.
order: 1
---

## Host

```bash
pnpm add @tv-stack/micro
pnpm add -D vite @module-federation/vite
# Only for the Solid helper:
pnpm add solid-js
```

## Mini app

```bash
pnpm add @tv-stack/micro
pnpm add -D vite @module-federation/vite
```

## Dependency

- `@module-federation/runtime` đi kèm `@tv-stack/micro`, ghim ở phiên bản mà package được kiểm thử (xem [Giới hạn](/stack/micro/limits)).
- `@module-federation/vite`, `vite` và `solid-js` là peer tuỳ chọn: cài những cái bạn dùng. `vite` và `@module-federation/vite` dành cho [preset build](/stack/micro/build-preset); `solid-js` dành cho [`MiniApp`](/stack/micro/host#solid-miniapp).
- Package chỉ có ESM và `"sideEffects": false`. Chỉ import các subpath bạn dùng: host không bao giờ phải trả cho `./solid`, `./remote` hay `./vite` trừ khi nó import chúng.

Tiếp theo: [dựng host](/stack/micro/host) và [viết một mini app](/stack/micro/mini-app).
