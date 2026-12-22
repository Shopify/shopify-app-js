# @shopify/shopify-app-session-storage-postgresql

## 9.0.5

## 9.0.4

## 9.0.3

## 9.0.2

## 9.0.1

## 9.0.0

### Major Changes

- 1e0adac: Apply the TLS settings of the database URL to the PostgreSQL connection, add an `ssl` option that is passed to `pg`, and require verified TLS in production. Before this change, the adapter ignored `sslmode`, `ssl`, `sslrootcert`, `sslcert` and `sslkey` in the URL. It connected without TLS unless the `PGSSLMODE` environment variable was set.

  ## Who is affected
  - **Apps that run with `NODE_ENV=production` and connect without verified TLS.** `PostgreSQLSessionStorage` now throws when you create it, unless TLS that checks the server's certificate and host name is on. Only the TLS setting that applies counts: the `ssl` option, else the TLS settings of the URL, else `PGSSLMODE`. The storage refuses a setting that is missing or turns TLS off, for example `sslmode=disable` or `ssl: false`. It also refuses `sslmode=no-verify`, `uselibpqcompat=true` with `sslmode=require`, `prefer` or `verify-ca`, and `rejectUnauthorized: false`. `withCredentials` without the `ssl` option is refused too, unless `PGSSLMODE` turns on verified TLS.
  - **Apps whose database URL has TLS settings, in every environment.** A URL with `sslmode=require`, `sslmode=prefer`, `sslmode=allow`, `sslmode=verify-ca`, `sslmode=verify-full` or `ssl=true` now connects over TLS and checks the server's certificate and host name. `pg` 8 treats all these `sslmode` values as `verify-full`. The connection fails if the server does not support TLS, or if a CA that Node trusts did not sign the certificate. This is common with providers that sign with their own CA, and with self-signed certificates.
  - A URL with `sslrootcert`, `sslcert` or `sslkey` now reads those files. The connection fails if a file does not exist.
  - An `sslmode`, `ssl=true` or `sslrootcert` in the URL replaces the `PGSSLMODE` environment variable, as it does in `pg`. For example, `sslmode=require` in the URL with `PGSSLMODE=no-verify` now checks the certificate.

  Outside production, a URL without TLS settings connects as before.

  ## What to change
  - In production, add `sslmode=verify-full` to the database URL, or pass the `ssl` option.
  - If your provider signs the certificate with its own CA, give that CA. Add `sslrootcert=<path to the CA file>` to the URL, or pass the CA in the `ssl` option:

    ```ts
    const sessionStorage = new PostgreSQLSessionStorage(
      'postgres://username:password@host/database',
      {ssl: {ca: process.env.DATABASE_CA_CERT}},
    );
    ```

  - If your database server cannot use TLS: in production, and only on a network you trust, pass `{allowInsecureConnection: true}`. Outside production, remove the TLS settings from the URL.

## 8.0.3

### Patch Changes

- 4893aae: Updated `@parcel/watcher`, ` isbot`, ` lossless-json`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies

  Update `mongodb` to ^7.8.0 to fix CVE-2026-119179 and SRV host-name validation. MongoDB server 4.4 or newer is required. The driver no longer applies `timeoutMS` or `timeoutMode`; use per-stage timeouts instead.

## 8.0.2

## 8.0.1

## 8.0.0

### Patch Changes

- Updated dependencies [d641a62]
  - @shopify/shopify-api@15.0.0
  - @shopify/shopify-app-session-storage@7.0.0

## 7.0.1

## 7.0.0

### Patch Changes

- c7ab037: Updated `isbot`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies
- Updated dependencies [9fec7af]
- Updated dependencies [c439dab]
- Updated dependencies [c7ab037]
- Updated dependencies [6675463]
- Updated dependencies [493094d]
- Updated dependencies [b1bcc27]
- Updated dependencies [84397d9]
- Updated dependencies [45f1a4b]
- Updated dependencies [857c598]
  - @shopify/shopify-api@14.0.0
  - @shopify/shopify-app-session-storage@6.0.0

## 6.0.1

### Patch Changes

- 85e7f8e: Updated `pg`, ` @types/pg` dependencies
- 346ad30: Updated `pg-connection-string` dependencies
- f86b725: Updated `graphql`, ` mysql2`, ` pg`, ` mongodb`, ` pg-connection-string`, ` redis` dependencies

## 6.0.0

### Major Changes

- dae035e: Store full online access user data (firstName, lastName, email, accountOwner, locale, collaborator, emailVerified) instead of only a numeric user ID. Previously the adapter serialised online session user info into a single `onlineAccessInfo` column containing just the user ID string, silently discarding all other user fields. Sessions now round-trip the complete user object.

  ## Automatic Migration

  The PostgreSQL session storage adapter includes an automatic migration system. When you upgrade to the new version, the migration will run automatically on the first connection. It replaces the single `onlineAccessInfo` column with individual typed columns:
  - `userId` (bigint, nullable). Preserved from the old `onlineAccessInfo` value
  - `firstName` (varchar(255), nullable)
  - `lastName` (varchar(255), nullable)
  - `email` (varchar(255), nullable)
  - `accountOwner` (boolean, nullable)
  - `locale` (varchar(255), nullable)
  - `collaborator` (boolean, nullable)
  - `emailVerified` (boolean, nullable)

  The migration runs inside a transaction. Existing sessions retain their `userId`. All other user fields (`firstName`, `lastName`, etc.) will be `NULL` for pre-existing rows and will be populated on the user's next authentication.

  ## Breaking Change

  If your application queries the `shopify_sessions` table directly and reads the `onlineAccessInfo` column, you will need to update those queries to use the new individual columns after migration.

  ## Manual Migration (Optional)

  If you prefer to run the migration manually before deploying, execute the following SQL:

  ```sql
  BEGIN;

  -- Add new individual user info columns
  ALTER TABLE "shopify_sessions"
    ADD COLUMN "userId" bigint,
    ADD COLUMN "firstName" varchar(255),
    ADD COLUMN "lastName" varchar(255),
    ADD COLUMN "email" varchar(255),
    ADD COLUMN "accountOwner" boolean,
    ADD COLUMN "locale" varchar(255),
    ADD COLUMN "collaborator" boolean,
    ADD COLUMN "emailVerified" boolean;

  -- Preserve userId from the old onlineAccessInfo column
  UPDATE "shopify_sessions"
    SET "userId" = CAST("onlineAccessInfo" AS BIGINT)
    WHERE "onlineAccessInfo" IS NOT NULL;

  -- Drop the old column
  ALTER TABLE "shopify_sessions" DROP COLUMN "onlineAccessInfo";

  COMMIT;
  ```

  **Note**: If you use a custom table name via the `sessionTableName` option, replace `shopify_sessions` with your table name.

  ## Backward Compatibility
  - Existing offline sessions are unaffected
  - Existing online sessions retain their `userId`; all other user fields will be populated on next sign-in
  - Apps that do not read user info fields from sessions are unaffected

### Minor Changes

- 49758dc: Add support for storing refresh tokens and refresh token expiration dates. This enables apps using expiring offline access tokens to automatically refresh tokens without user re-authentication.

  ## Automatic Migration

  The package includes an automatic migration system that will update your database when you upgrade. The migration adds two new nullable columns to your session table:
  - `refreshToken` (varchar 255) - stores the refresh token string
  - `refreshTokenExpires` (bigint) - stores the refresh token expiration as a millisecond timestamp

  The migration runs automatically when your application starts. No manual intervention is required.

  ## Manual Migration (Optional)

  If you prefer to run the migration manually:

  ```sql
  ALTER TABLE "shopify_sessions"
  ADD COLUMN "refreshToken" varchar(255),
  ADD COLUMN "refreshTokenExpires" bigint;
  ```

  ## Enabling Expiring Offline Access Tokens

  To enable expiring offline access tokens, set the future flag when configuring your app:

  ```typescript
  import {shopifyApp} from '@shopify/shopify-app-react-router/server';
  import {PostgreSQLSessionStorage} from '@shopify/shopify-app-session-storage-postgresql';

  const shopify = shopifyApp({
    future: {
      expiringOfflineAccessTokens: true,
    },
    sessionStorage: new PostgreSQLSessionStorage(
      'postgres://username:password@host/database',
    ),
    // ... other config
  });
  ```

  The migration runs automatically at startup before any database operations, so the columns will be ready when your app starts handling sessions with refresh tokens.

  ## Using the Refresh Token

  The refresh token will now be available on the `Session` object if your app is using expiring offline access tokens.
  - New OAuth flows will automatically store refresh tokens.
  - Existing sessions continue to work without refresh tokens (the new fields are optional/nullable).
  - The migration is tracked in the migrations table to prevent duplicate execution.

  ## Backward Compatibility

  This change is fully backward compatible:
  - The new columns are nullable, so existing sessions are unaffected.
  - Applications that do not enable `expiringOfflineAccessTokens` will not store or use refresh tokens.
  - The `storeSession` method dynamically handles fields, so it works with or without refresh token data.

### Patch Changes

- d5ae946: Publish TypeScript source files to npm so "Go to Definition" in IDEs navigates to real source code instead of compiled `.d.ts` declaration files. Source maps already pointed to the correct paths — the source files just weren't included in the published packages.
- Updated dependencies [0d4a3f7]
- Updated dependencies [4c1789b]
- Updated dependencies [78c8968]
- Updated dependencies [d5ae946]
- Updated dependencies [0bb7837]
- Updated dependencies [1eb863d]
  - @shopify/shopify-api@13.0.0
  - @shopify/shopify-app-session-storage@5.0.0

## 5.0.5

## 5.0.4

## 5.0.3

## 5.0.2

## 5.0.1

## 5.0.0

### Major Changes

- [dc41d09]: `@shopify/shopify-api` now requires Node >= v20.10.0.

  As `@shopify/shopify-api` is a peer dependency, this is a breaking change, though we expect real world impact to be minimal for most users.

  If you are using Node, make sure you are using Node version 20.10.0 or above

### Patch Changes

- 8be051e: Updated `pg`, ` @types/pg` dependencies
- Updated dependencies [dc41d09]
- Updated dependencies [c3005a6]
- Updated dependencies [dc41d09]
- Updated dependencies [a5be0d0]
- Updated dependencies [6606d39]
- Updated dependencies [48d3631]
- Updated dependencies [7d8aa81]
- Updated dependencies [089f4fd]
- Updated dependencies [dc41d09]
  - @shopify/shopify-api@12.0.0
  - @shopify/shopify-app-session-storage@4.0.0

## 4.0.20

## 4.0.19

### Patch Changes

- b37ae03: Updated `pg-connection-string` dependencies
- e298a0c: Fix issue with missing sourcemaps

## 4.0.18

### Patch Changes

- 7ac7fa6: Updated `pg-connection-string` dependencies

## 4.0.17

### Patch Changes

- 981c948: Update directory path

## 4.0.16

## 4.0.15

### Patch Changes

- 9a025e7: Updated `pg` dependencies

## 4.0.14

## 4.0.13

## 4.0.12

## 4.0.11

## 4.0.10

## 4.0.9

## 4.0.8

### Patch Changes

- fc0a1f0: Updated `pg-connection-string` dependencies

## 4.0.7

## 4.0.6

## 4.0.5

## 4.0.4

## 4.0.3

## 4.0.2

## 4.0.1

## 4.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- 36e3c62: Add support for Node 22.

### Patch Changes

- Updated dependencies [d9f2601]
- Updated dependencies [92b6772]
- Updated dependencies [b5a4735]
- Updated dependencies [a42efff]
- Updated dependencies [9749f45]
- Updated dependencies [36e3c62]
- Updated dependencies [6970109]
  - @shopify/shopify-api@11.0.0
  - @shopify/shopify-app-session-storage@3.0.0

## 3.0.5

### Patch Changes

- a8d4b3e: Updated @shopify/shopify-api dependency to also allow v10+ since there were no breaking changes affecting this package.

## 3.0.4

### Patch Changes

- Updated dependencies [16f52ee]
- Updated dependencies [8c97e8a]
  - @shopify/shopify-api@9.7.2
  - @shopify/shopify-app-session-storage@2.1.4

## 3.0.3

### Patch Changes

- 4aa4b59: Bump shopify-api to v9.6.0
- 883fe7b: Bumps @shopify/shopify-api to v9.6.2
- 753d406: Update @shopify/shopify-api to v9.7.1
- Updated dependencies [4aa4b59]
- Updated dependencies [883fe7b]
- Updated dependencies [753d406]
  - @shopify/shopify-app-session-storage@2.1.3

## 3.0.2

### Patch Changes

- 3938adc: Update shopify-api-js to v9.5
- c6c975f: Update @shopify/shopify-api to 9.5.1
- Updated dependencies [3938adc]
- Updated dependencies [c6c975f]
  - @shopify/shopify-app-session-storage@2.1.2

## 3.0.1

### Patch Changes

- 02a8341: Updated dependency on `@shopify/shopify-api` to 9.3.1
- 321d6a4: Update @shopify/shopify-api to 9.3.2
- Updated dependencies [02a8341]
- Updated dependencies [321d6a4]
  - @shopify/shopify-app-session-storage@2.1.1

## 3.0.0

### Minor Changes

- 64e0246: Update shopify-api version to 9.2.0

### Patch Changes

- 79193cc: Updated the `pg` dependency to v8.11.3
- f5742c1: Updated dependency on `@shopify/shopify-api`
- Updated dependencies [f5742c1]
- Updated dependencies [64e0246]
  - @shopify/shopify-app-session-storage@2.1.0

## 2.0.4

### Patch Changes

- b4eeb24: Improved and simplified package.json dependencies
- b998c30: Bump shopify-api version from 9.0.1 to 9.0.2
- Updated dependencies [b4eeb24]
- Updated dependencies [b998c30]
  - @shopify/shopify-app-session-storage@2.0.4

## 2.0.3

### Patch Changes

- d3e4b5e: Updated the dependency on `@shopify/shopify-api`
- Updated dependencies [d3e4b5e]
  - @shopify/shopify-app-session-storage@2.0.3

## 2.0.2

### Patch Changes

- 3685bd4: Bump shopify-api to ^8.1.1
- Updated dependencies [3685bd4]
  - @shopify/shopify-app-session-storage@2.0.2

## 2.0.1

### Patch Changes

- 6d12840: Updating dependencies on @shopify/shopify-api
- Updated dependencies [6d12840]
  - @shopify/shopify-app-session-storage@2.0.1

## 2.0.0

### Major Changes

- f837060: **Removed support for Node 14**

  Node 14 has reached its [EOL](https://endoflife.date/nodejs), and dependencies to this package no longer work on Node 14.
  Because of that, we can no longer support that version.

  If your app is running on Node 14, you'll need to update to a more recent version before upgrading this package.

  This upgrade does not require any code changes.

### Patch Changes

- a69d6fc: Updating dependency on @shopify/shopify-api to v.8.0.1
- Updated dependencies [f837060]
- Updated dependencies [a69d6fc]
  - @shopify/shopify-app-session-storage@2.0.0

## 1.1.11

### Patch Changes

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage@1.1.10

## 1.1.10

### Patch Changes

- 5b862fe: Upgraded shopify-api dependency to 7.6.0
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage@1.1.9

## 1.1.9

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage@1.1.8

## 1.1.8

### Patch Changes

- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage@1.1.7

## 1.1.7

### Patch Changes

- 32296d7: Update @shopify/shopify-api dependency to 7.5.0
- Updated dependencies [32296d7]
  - @shopify/shopify-app-session-storage@1.1.6

## 1.1.6

### Patch Changes

- 93e9126: Updating @shopify/shopify-api dependency
- Updated dependencies [93e9126]
  - @shopify/shopify-app-session-storage@1.1.5

## 1.1.5

### Patch Changes

- b3453ff: Bumping @shopify/shopify-api dependency to latest version
- Updated dependencies [b3453ff]
  - @shopify/shopify-app-session-storage@1.1.4

## 1.1.4

### Patch Changes

- 278a759: Bumps [pg](https://github.com/brianc/node-postgres/tree/HEAD/packages/pg) from 8.10.0 to 8.11.0. See pg's [changelog](https://github.com/brianc/node-postgres/blob/master/CHANGELOG.md) for more details.

## 1.1.3

### Patch Changes

- e1d4f4f: Add @shopify/shopify-api as a peerDependencies entry for each session-storage package, to avoid API library conflicts (e.g., scopesArray.map error). Should help avoid issues like #93
- 1d007e8: Bumps [@shopify/shopify-api](../../shopify-api) from 7.0.0 to 7.1.0. See `@shopify/shopify-api`'s [changelog](../../shopify-api/CHANGELOG.md) for more details.
- d4f3891: Bump pg from 8.9.0 to 8.10.0. See [changelog](https://github.com/brianc/node-postgres/blob/master/CHANGELOG.md) for details.
- Updated dependencies [e1d4f4f]
- Updated dependencies [1d007e8]
  - @shopify/shopify-app-session-storage@1.1.3

## 1.1.2

### Patch Changes

- e4f3415: Bump @shopify/shopify-api from 6.2.0 to 7.0.0. See [changelog](../../shopify-api/CHANGELOG.md) for details.
- 8615a8a: PostgreSQL session storage to use a connection pool instead of a single client connection. Fixes #156, #168
- 3969855: Use decodeURIComponent on password, user, database name fields prior to calling underlying MySQL connection. Fixes #163. Also applied to postgresql adapter.
- Updated dependencies [e4f3415]
  - @shopify/shopify-app-session-storage@1.1.2

## 1.1.1

### Patch Changes

- 97346b3: Fix #132: mysql migrator was unable to detect already applied migrations
- Updated dependencies [97346b3]
  - @shopify/shopify-app-session-storage@1.1.1

## 1.1.0

### Minor Changes

- becc305: Migrations capabilities that can handle persistence changes for all session storage implementations

### Patch Changes

- 8cadd09: Modify postgres to make table and column names case sensitive. Fixes Shopify/shopify-api-js#460
- 8f5749f: Increase size of 'scope' column to 1024 for session storage implementation for RDBMS
- eaa6b18: Update to support PostgreSQL v15 breaking changes
- b6501b0: Bump typescript to 4.9.5
- 348b5af: Bump @ypes/pg to 8.6.6
- Updated dependencies [b6501b0]
- Updated dependencies [becc305]
  - @shopify/shopify-app-session-storage@1.1.0

## 1.0.2

### Patch Changes

- 222b755: Updating @shopify/shopify-api to v6.1.0
- Updated dependencies [222b755]
  - @shopify/shopify-app-session-storage@1.0.2

## 1.0.1

### Patch Changes

- 1eccbd6: Reapply a fix for a bug where the PostgreSQL session storage always attempted to create the sessions table
- 866b50c: Update dependencies on shopify-api v6.0.2
- Updated dependencies [866b50c]
  - @shopify/shopify-app-session-storage@1.0.1

## 1.0.0

### Major Changes

- Initial public release of @shopify/shopify-app-session-storage-postgresql
