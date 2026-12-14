---
'@shopify/shopify-api': patch
---

Fixed `webhooks.register()` writing a shop's subscription id onto the shared registry handler on update, which made later creates for other shops send a stale `id` instead of `topic`.
