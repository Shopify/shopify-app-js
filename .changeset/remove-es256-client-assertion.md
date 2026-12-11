---
'@shopify/shopify-api': major
'@shopify/shopify-app-express': major
---

`createClientAssertion` no longer signs with ECDSA P-256 keys (ES256) and throws `InvalidClientAssertionError` for an ECDSA key; apps should sign with an RSA key (RS256) of 3072 bits or more, as Shopify requires for newly registered keys. Keys already registered keep working at Shopify, but this helper will no longer sign with EC keys.
