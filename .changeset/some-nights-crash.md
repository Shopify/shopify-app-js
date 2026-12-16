---
'@shopify/shopify-api': patch
---

Fix app proxy signature validation rejecting valid requests whose query contains uppercase or punctuated param names, by sorting params in code-unit order as Shopify does when signing.
