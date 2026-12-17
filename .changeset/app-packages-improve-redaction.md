---
'@shopify/shopify-app-remix': patch
'@shopify/shopify-app-react-router': patch
---

Improve redaction:

- `authenticate.admin` no longer writes the session token to debug logs. The log entry now shows only whether the token came from the `Authorization` header or the `id_token` search param.
