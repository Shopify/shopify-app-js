---
'@shopify/shopify-api': major
'@shopify/shopify-app-express': major
---

`createClientAssertion` now requires an RSA key of at least 3072 bits, up from 2048, and throws `InvalidClientAssertionError` for a smaller one. Shopify requires 3072 bits for newly registered client assertion keys.
