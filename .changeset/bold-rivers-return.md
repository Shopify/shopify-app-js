---
'@shopify/shopify-app-session-storage-mysql': patch
---

Raise the minimum mysql2 version to ^3.25.0 to fix CVE-2026-139877 (GHSA-f763-mv98-7rv9), a SQL injection in client-side escaping when MySQL runs with NO_BACKSLASH_ESCAPES in sql_mode.
