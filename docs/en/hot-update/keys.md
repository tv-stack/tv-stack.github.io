---
title: Keys and rotation
description: Make the signing key pair, keep the private key out of the repository, rotate keys, and what to do if one leaks.
order: 5
---

```bash
pnpm exec hot-update keygen --out ~/keys --key-id 2026-01
# ~/keys/2026-01.private.pem   (mode 600: the signing key)
# ~/keys/2026-01.public.json   ({ keyId, jwk }: put the jwk in publicKeys)
```

## Where each key lives

- **Never commit the private key.** Keep it in your CI's secret store and pass it as `HOT_UPDATE_PRIVATE_KEY` (the PEM text, or its base64), or as a file (`--key-file`, `HOT_UPDATE_PRIVATE_KEY_FILE`) that the job writes and deletes. The key id comes from `--key-id` or `HOT_UPDATE_KEY_ID`.
- The public key goes in the shell's code (`publicKeys`, by key id), so it ships with the store package:

```ts
createHotUpdate({
  // …
  publicKeys: {
    "2026-01": { kty: "EC", crv: "P-256", x: "…", y: "…" },
  },
});
```

A manifest names the key id it was signed with; a device refuses a manifest whose key id is not in its `publicKeys` (`BAD_SIGNATURE`).

## Rotation {#rotation}

Rotate yearly, or when someone with access leaves:

<ol class="steps">
<li><div class="box"><b>Make the new key</b><span><code>hot-update keygen --key-id 2027-01</code></span></div></li>
<li><div class="box"><b>Ship both public keys</b><span>a store update whose <code>publicKeys</code> has both <code>2026-01</code> and <code>2027-01</code>.</span></div></li>
<li><div class="box"><b>Sign with the new key</b><span>once most devices run that store update. Devices on older shells keep the versions they have: they refuse the new key's manifests with <code>BAD_SIGNATURE</code>.</span></div></li>
<li><div class="box"><b>Drop the old key</b><span>in a later store update, remove <code>2026-01</code>.</span></div></li>
</ol>

## If a private key leaks

Ship a store update without it as fast as the store allows. Until then keep the channels signed with the old key pointing at known good versions: a leaked key can sign anything those devices accept. Shells that trust only new keys are safe.
