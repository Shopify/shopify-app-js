---
"@shopify/shopify-api": patch
"@shopify/shopify-app-express": patch
---

Only accept Admin session tokens when loading an Admin session. `shopify.session.getCurrentId` and `validateAuthenticatedSession` now reject session tokens whose destination is not an https shop origin or whose issuer is not that shop's `/admin`, such as tokens from checkout and customer account extensions, instead of selecting the shop's Admin session.
