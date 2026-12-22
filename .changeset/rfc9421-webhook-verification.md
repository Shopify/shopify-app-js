---
'@shopify/shopify-api': minor
---

Verify per-attempt RFC 9421 (`tag="shopify-webhook-v1"`) webhook signatures with `Content-Digest` and a 5-minute replay window (30s clock skew), falling back to legacy `[X-]Shopify-Hmac-SHA256` only when no `shopify-webhook-v1` signature is present. Adds optional `webhookKeyId` config and per-call `keyId` override for custom key IDs.
