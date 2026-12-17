---
'@shopify/shopify-app-remix': patch
'@shopify/shopify-app-react-router': patch
---

Misc changes:

- Embedded apps now always send a `Content-Security-Policy` `frame-ancestors` header. When a request has no valid `shop`, only the Shopify admin can frame the page, and a `Content-Security-Policy` your app has already set on the response is kept.
- `boundary.error` now shows the body of a `Response` your app throws as plain text instead of HTML. If you relied on it to render HTML from a thrown response, render that HTML in your own `ErrorBoundary`.
