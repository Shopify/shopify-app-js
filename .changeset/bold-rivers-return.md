---
'@shopify/shopify-app-session-storage-mysql': patch
---

Raise the minimum mysql2 version to ^3.25.0 to fix CVE-2026-139877 (GHSA-f763-mv98-7rv9), a SQL injection in client-side escaping when MySQL runs with NO_BACKSLASH_ESCAPES in sql_mode.

Add an `ssl` option for the MySQL connection pool. Use it to configure verified TLS for MySQL authentication with mysql2 3.26 and later, which disable RSA public key retrieval over connections without TLS by default.
