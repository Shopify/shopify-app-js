---
'@shopify/shopify-api': patch
---

Misc changes:

- REST resources now percent-encode IDs before adding them to the request path, and throw a `RestResourceError` when an ID is `.` or `..`. `find()` now also throws a `RestResourceError` when the resource's own ID is missing or empty, instead of requesting the list endpoint.
- REST resources now ignore `__proto__` and `constructor` keys in the data they load.
- The REST client now always calls the shop over HTTPS. The `hostScheme` setting only applies to your app's own URL.
- `billing.createUsageRecord` now sends the `idempotencyKey` you pass to Shopify, so repeating a call with the same key doesn't create a second usage record.
