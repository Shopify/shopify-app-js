---
'@shopify/shopify-api': patch
---

Improve redaction:

- The `InvalidJwtError` that `shopify.session.decodeSessionToken` throws no longer has the session token in its message.
