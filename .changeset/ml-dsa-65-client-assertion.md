---
'@shopify/shopify-api': minor
---

`createClientAssertion` now signs with ML-DSA-65 keys, the post-quantum algorithm that Shopify accepts for client assertion keys. Pass an ML-DSA-65 private `CryptoKey`, and the assertion's `alg` is `ML-DSA-65` (RFC 9964). This needs a runtime whose Web Crypto API implements ML-DSA, such as Node.js 24.7 or later; on Node.js 22 and Cloudflare Workers, keep signing with an RSA key of 3072 bits or more. ML-DSA-44 and ML-DSA-87 keys throw `InvalidClientAssertionError`, because Shopify accepts only ML-DSA-65.
