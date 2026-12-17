---
'@shopify/shopify-app-session-storage-redis': major
---

`RedisSessionStorage.withCredentials` now connects to Redis over TLS, with a `rediss://` URL. If your Redis server doesn't support TLS, pass a `redis://` URL to the `RedisSessionStorage` constructor instead.
