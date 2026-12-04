---
"@shopify/shopify-app-remix": patch
"@shopify/shopify-app-react-router": patch
---

`authenticate.pos` in React Router and `authenticate.public.pos` in Remix now reject session tokens that the shop's admin did not issue, such as tokens from checkout and customer account extensions, with a 401.
