---
'@shopify/shopify-app-remix': patch
'@shopify/shopify-app-react-router': patch
---

Stop writing the session token and app proxy query parameters to debug logs. The admin authenticate log now says whether the token came from the header or the search params, and the app proxy log names only the shop.
