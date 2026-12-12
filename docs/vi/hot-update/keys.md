---
title: Khoá và xoay vòng khoá
description: Tạo cặp khoá ký, giữ khoá bí mật ngoài repository, xoay vòng khoá, và làm gì nếu khoá bị lộ.
order: 5
---

```bash
pnpm exec hot-update keygen --out ~/keys --key-id 2026-01
# ~/keys/2026-01.private.pem   (mode 600: the signing key)
# ~/keys/2026-01.public.json   ({ keyId, jwk }: put the jwk in publicKeys)
```

## Mỗi khoá nằm ở đâu

- **Không bao giờ commit khoá bí mật.** Giữ nó trong kho bí mật của CI và truyền vào bằng `HOT_UPDATE_PRIVATE_KEY` (nội dung PEM, hoặc base64 của nó), hoặc bằng một file (`--key-file`, `HOT_UPDATE_PRIVATE_KEY_FILE`) mà job ghi ra rồi xoá. Id khoá lấy từ `--key-id` hoặc `HOT_UPDATE_KEY_ID`.
- Khoá công khai nằm trong code của shell (`publicKeys`, theo id khoá), nên nó đi kèm gói trên store:

```ts
createHotUpdate({
  // …
  publicKeys: {
    "2026-01": { kty: "EC", crv: "P-256", x: "…", y: "…" },
  },
});
```

Manifest ghi id của khoá đã ký nó; thiết bị từ chối manifest có id khoá không nằm trong `publicKeys` của nó (`BAD_SIGNATURE`).

## Xoay vòng khoá {#rotation}

Xoay vòng mỗi năm, hoặc khi có người từng có quyền truy cập rời đi:

<ol class="steps">
<li><div class="box"><b>Tạo khoá mới</b><span><code>hot-update keygen --key-id 2027-01</code></span></div></li>
<li><div class="box"><b>Phát hành cả hai khoá công khai</b><span>một bản cập nhật store có <code>publicKeys</code> gồm cả <code>2026-01</code> và <code>2027-01</code>.</span></div></li>
<li><div class="box"><b>Ký bằng khoá mới</b><span>khi phần lớn thiết bị đã chạy bản cập nhật store đó. Thiết bị còn ở shell cũ giữ các phiên bản đang có: chúng từ chối manifest ký bằng khoá mới với <code>BAD_SIGNATURE</code>.</span></div></li>
<li><div class="box"><b>Bỏ khoá cũ</b><span>trong một bản cập nhật store sau, gỡ <code>2026-01</code>.</span></div></li>
</ol>

## Nếu khoá bí mật bị lộ

Phát hành một bản cập nhật store không có khoá đó nhanh nhất mà store cho phép. Trong lúc chờ, giữ các kênh ký bằng khoá cũ trỏ tới các phiên bản đã biết là tốt: khoá bị lộ có thể ký bất cứ thứ gì mà các thiết bị đó chấp nhận. Shell chỉ tin khoá mới thì an toàn.
