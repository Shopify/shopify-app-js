# Session Storage Adapter for MySQL DB

This package implements the `SessionStorage` interface that works with an instance of [MySQL](https://www.mysql.com), using the `mysql.Pool` as the underlying connection resource.

```js
import {shopifyApp} from '@shopify/shopify-app-express';
import {MySQLSessionStorage} from '@shopify/shopify-app-session-storage-mysql';

const shopify = shopifyApp({
  sessionStorage: new MySQLSessionStorage(
    'mysql://username:password@host/database',
    {connectionPoolLimit: 10}, // optional
  ),
  // ...
});

// OR

const shopify = shopifyApp({
  sessionStorage: new MySQLSessionStorage(
    new URL('mysql://username:password@host/database'),
    {connectionPoolLimit: 10}, // optional
  ),
  // ...
});

// OR

const shopify = shopifyApp({
  sessionStorage: MySQLSessionStorage.withCredentials(
    'host.com',
    'thedatabase',
    'username',
    'password',
    {connectionPoolLimit: 10}, // optional
  ),
  // ...
});
```

## TLS connections

Pass the `ssl` option to configure TLS for the underlying `mysql2` connection pool:

```typescript
const storage = new MySQLSessionStorage(
  'mysql://username:password@host/database',
  {
    ssl: {
      ca: process.env.DATABASE_CA_CERT,
      verifyIdentity: true,
    },
  },
);
```

This verifies the server certificate and host name. Set `ca` to the PEM certificate of your database provider's CA. Omit `ca` if the server certificate is signed by a CA that Node.js already trusts. The same `ssl` option is accepted by `withCredentials` and is used again after `disconnect()` reconnects the pool.

`mysql2` 3.26 and later require TLS, a trusted server public key, or explicit permission to retrieve the public key for full `caching_sha2_password` authentication. Configure TLS with this option when you use the adapter with these servers.

## Expiring Offline Access Tokens

This package supports the storage of refresh tokens and refresh token expiration dates, which enables apps to use [expiring offline access tokens](https://shopify.dev/docs/apps/auth/access-token-types/offline-access-tokens#expiring-offline-access-tokens). The required database columns are added automatically via a migration that runs on the first connection after upgrading.

To enable this feature, set the `future.expiringOfflineAccessTokens` flag in your app configuration:

```typescript
future: {
  expiringOfflineAccessTokens: true,
}
```

For detailed migration instructions, see [MIGRATION_TO_EXPIRING_TOKENS.md](./MIGRATION_TO_EXPIRING_TOKENS.md).

If you prefer to use your own implementation of a session storage mechanism that is compatible with the `@shopify/shopify-app-express` package, see the [implementing session storage guide](../shopify-app-session-storage/implementing-session-storage.md).
