---
'@shopify/shopify-api': minor
---

`createClientAssertion` now logs a one-time deprecation warning per process when signing with an `ES256` (ECDSA P-256) key or an RSA key shorter than 3072 bits (2048 to 3071 bits), recommending rotation to an `ML-DSA-65` key or an RSA key of at least 3072 bits. Existing registered `ES256` and 2048-to-3071-bit RSA keys continue to sign valid JWTs without breaking changes.
