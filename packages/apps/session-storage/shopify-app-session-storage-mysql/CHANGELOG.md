# @shopify/shopify-app-session-storage-mysql

## 8.0.9

## 8.0.8

## 8.0.7

## 8.0.6

## 8.0.5

### Patch Changes

- 408fe14: Raise the minimum mysql2 version to ^3.25.0 to fix CVE-2026-139877 (GHSA-f763-mv98-7rv9), a SQL injection in client-side escaping when MySQL runs with NO_BACKSLASH_ESCAPES in sql_mode.

  Add an `ssl` option for the MySQL connection pool. Use it to configure verified TLS for MySQL authentication with mysql2 3.26 and later, which disable RSA public key retrieval over connections without TLS by default.

## 8.0.4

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

- f362cca: Updated `mysql2` dependencies
- f86b725: Updated `graphql`, ` mysql2`, ` pg`, ` mongodb`, ` pg-connection-string`, ` redis` dependencies

## 6.0.0

### Major Changes

- dae035e: Store full online access user data (firstName, lastName, email, accountOwner, locale, collaborator, emailVerified) instead of only a numeric user ID. Previously the adapter serialised online session user info into a single `onlineAccessInfo` column containing just the user ID string, silently discarding all other user fields. Sessions now round-trip the complete user object.

  ## Automatic Migration

  The MySQL session storage adapter includes an automatic migration system. When you upgrade to the new version, the migration will run automatically on the first connection. It replaces the single `onlineAccessInfo` column with individual typed columns:
  - `userId` (BIGINT, nullable). Preserved from the old `onlineAccessInfo` value
  - `firstName` (varchar(255), nullable)
  - `lastName` (varchar(255), nullable)
  - `email` (varchar(255), nullable)
  - `accountOwner` (tinyint, nullable). Stored as 0/1
  - `locale` (varchar(255), nullable)
  - `collaborator` (tinyint, nullable). Stored as 0/1
  - `emailVerified` (tinyint, nullable). Stored as 0/1

  Existing sessions retain their `userId`. All other user fields (`firstName`, `lastName`, etc.) will be `NULL` for pre-existing rows and will be populated on the user's next authentication.

  ## Breaking Change

  If your application queries the `shopify_sessions` table directly and reads the `onlineAccessInfo` column, you will need to update those queries to use the new individual columns after migration.

  ## Manual Migration (Optional)

  If you prefer to run the migration manually before deploying, execute the following SQL:

  ```sql
  -- Add new individual user info columns
  ALTER TABLE `shopify_sessions`
    ADD COLUMN `userId` BIGINT,
    ADD COLUMN `firstName` varchar(255),
    ADD COLUMN `lastName` varchar(255),
    ADD COLUMN `email` varchar(255),
    ADD COLUMN `accountOwner` tinyint,
    ADD COLUMN `locale` varchar(255),
    ADD COLUMN `collaborator` tinyint,
    ADD COLUMN `emailVerified` tinyint;

  -- Preserve userId from the old onlineAccessInfo column
  UPDATE `shopify_sessions`
    SET `userId` = CAST(`onlineAccessInfo` AS UNSIGNED)
    WHERE `onlineAccessInfo` IS NOT NULL;

  -- Drop the old column
  ALTER TABLE `shopify_sessions` DROP COLUMN `onlineAccessInfo`;
  ```

  **Note**: If you use a custom table name via the `sessionTableName` option, replace `shopify_sessions` with your table name.

  ## Backward Compatibility
  - Existing offline sessions are unaffected
  - Existing online sessions retain their `userId`; all other user fields will be populated on next sign-in
  - Apps that do not read user info fields from sessions are unaffected

### Minor Changes

- d8481cb: Add support for storing refresh tokens and refresh token expiration dates. This enables apps using expiring offline access tokens to automatically refresh tokens without user re-authentication.

  ## What Changed

  Two new columns have been added to the session storage table to support expiring offline access tokens:
  - `refreshToken` (varchar(255), nullable) - Stores the refresh token used to obtain new access tokens
  - `refreshTokenExpires` (integer, nullable) - Stores the expiration date of the refresh token

  ## Automatic Migration

  When you upgrade to this version, the package will automatically run a migration to add the new columns to your existing session table. No manual intervention is required.

  The migration is idempotent and safe to run multiple times.

  ## Manual Migration

  If you prefer to run the migration manually before upgrading, execute the following SQL:

  ```sql
  ALTER TABLE shopify_sessions
    ADD COLUMN refreshToken varchar(255),
    ADD COLUMN refreshTokenExpires integer NULL;
  ```

  Replace `shopify_sessions` with your table name if you have configured a custom `sessionTableName`.

  ## How to Enable

  To use expiring offline access tokens, update your app configuration:

  ```typescript
  import {shopifyApp} from '@shopify/shopify-app-react-router/server';
  import {MySQLSessionStorage} from '@shopify/shopify-app-session-storage-mysql';

  const shopify = shopifyApp({
    future: {
      expiringOfflineAccessTokens: true,
    },
    sessionStorage: new MySQLSessionStorage(
      'mysql://username:password@host/database',
    ),
    // ... other config
  });
  ```

  The migration runs automatically at startup before any database operations, so the columns will be ready when your app starts handling sessions with refresh tokens.

  ## Notes
  - Existing sessions will continue to work without refresh tokens (the new fields are nullable)
  - New OAuth flows will automatically store refresh tokens when the feature is enabled
  - The refresh token expiration is stored in seconds in the database and converted to milliseconds when loaded into the Session object

### Patch Changes

- 9fc24d2: Updated `mysql2` dependencies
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

### Patch Changes

- f5a3027: Updated `mysql2` dependencies

## 5.0.3

## 5.0.2

## 5.0.1

## 5.0.0

### Major Changes

- [dc41d09]: `@shopify/shopify-api` now requires Node >= v20.10.0.

  As `@shopify/shopify-api` is a peer dependency, this is a breaking change, though we expect real world impact to be minimal for most users.

  If you are using Node, make sure you are using Node version 20.10.0 or above

### Patch Changes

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

- bbf553e: Updated `mysql2` dependencies
- e298a0c: Fix issue with missing sourcemaps

## 4.0.18

### Patch Changes

- e13f8f2: Updated `mysql2` dependencies

## 4.0.17

### Patch Changes

- 981c948: Update directory path

## 4.0.16

## 4.0.15

### Patch Changes

- 4455445: Updated `mysql2` dependencies

## 4.0.14

## 4.0.13

## 4.0.12

## 4.0.11

### Patch Changes

- e7d9103: Updated `mysql2` dependencies

## 4.0.10

### Patch Changes

- 8fbff4d: Updated `mysql2` dependencies

## 4.0.9

### Patch Changes

- 71b6144: Updated `mysql2` dependencies

## 4.0.8

## 4.0.7

### Patch Changes

- d2e3201: Updated `mysql2` dependencies

## 4.0.6

## 4.0.5

## 4.0.4

## 4.0.3

## 4.0.2

### Patch Changes

- 1de1f15: bump jose from 5.4.0 to 5.4.1

## 4.0.1

### Patch Changes

- 1bb1034: Updated `mysql2` to v3.10.0

## 4.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- 36e3c62: Add support for Node 22.

### Patch Changes

- ec6bdfc: Bump mysql2 from 3.9.2 to 3.9.7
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

## 1.1.13

### Patch Changes

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage@1.1.10

## 1.1.12

### Patch Changes

- 5b862fe: Upgraded shopify-api dependency to 7.6.0
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage@1.1.9

## 1.1.11

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage@1.1.8

## 1.1.10

### Patch Changes

- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage@1.1.7

## 1.1.9

### Patch Changes

- 32296d7: Update @shopify/shopify-api dependency to 7.5.0
- Updated dependencies [32296d7]
  - @shopify/shopify-app-session-storage@1.1.6

## 1.1.8

### Patch Changes

- 93e9126: Updating @shopify/shopify-api dependency
- Updated dependencies [93e9126]
  - @shopify/shopify-app-session-storage@1.1.5

## 1.1.7

### Patch Changes

- b3453ff: Bumping @shopify/shopify-api dependency to latest version
- Updated dependencies [b3453ff]
  - @shopify/shopify-app-session-storage@1.1.4

## 1.1.6

### Patch Changes

- f5bb9f1: Bumps [mysql2](https://github.com/sidorares/node-mysql2) from 3.3.0 to 3.3.1. See mysql2's [changelog](https://github.com/sidorares/node-mysql2/blob/master/Changelog.md) for more details.

## 1.1.5

### Patch Changes

- e1d4f4f: Add @shopify/shopify-api as a peerDependencies entry for each session-storage package, to avoid API library conflicts (e.g., scopesArray.map error). Should help avoid issues like #93
- 2dd9ba5: Bumps [mysql2](Bumps mysql2 from 3.2.1 to 3.2.4.) from 3.2.1 to 3.2.4. See mysql2 [changelog](https://github.com/sidorares/node-mysql2/blob/master/Changelog.md) for more details.
- 1d007e8: Bumps [@shopify/shopify-api](../../shopify-api) from 7.0.0 to 7.1.0. See `@shopify/shopify-api`'s [changelog](../../shopify-api/CHANGELOG.md) for more details.
- 9aaf402: Bumps [mysql2](https://github.com/sidorares/node-mysql2) from 3.2.4 to 3.3.0. See mysql2's [changelog](https://github.com/sidorares/node-mysql2/blob/master/Changelog.md) for more details.
- Updated dependencies [e1d4f4f]
- Updated dependencies [1d007e8]
  - @shopify/shopify-app-session-storage@1.1.3

## 1.1.4

### Patch Changes

- d6171e2: Bump mysql2 from 3.2.0 to 3.2.1. See [mysql2 changelog](https://github.com/sidorares/node-mysql2/blob/master/Changelog.md#321-2023-04-13) for details.
- 9a65092: In 1.0.2 of MySQLSessionStorage, the constructor could accept either a URL object or a URL string. The string option was accidentally removed, starting 1.1.0. This patch adds it back in. Fixes #204

## 1.1.3

### Patch Changes

- 335c8df: MySQL session storage to use a connection pool instead of a single client connection. Fixes #150, #185
- 502b4c7: Bumps mysql2 from 3.1.2 to 3.2.0.
- e4f3415: Bump @shopify/shopify-api from 6.2.0 to 7.0.0. See [changelog](../../shopify-api/CHANGELOG.md) for details.
- 3969855: Use decodeURIComponent on password, user, database name fields prior to calling underlying MySQL connection. Fixes #163. Also applied to postgresql adapter.
- Updated dependencies [e4f3415]
  - @shopify/shopify-app-session-storage@1.1.2

## 1.1.2

### Patch Changes

- 97346b3: Fix #132: mysql migrator was unable to detect already applied migrations
- Updated dependencies [97346b3]
  - @shopify/shopify-app-session-storage@1.1.1

## 1.1.1

### Patch Changes

- a37f9db: Bump mysql2 to 3.1.2

## 1.1.0

### Minor Changes

- becc305: Migrations capabilities that can handle persistence changes for all session storage implementations

### Patch Changes

- 8f5749f: Increase size of 'scope' column to 1024 for session storage implementation for RDBMS
- b6501b0: Bump typescript to 4.9.5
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

- 866b50c: Update dependencies on shopify-api v6.0.2
- Updated dependencies [866b50c]
  - @shopify/shopify-app-session-storage@1.0.1

## 1.0.0

### Major Changes

- Initial public release of @shopify/shopify-app-session-storage-mysql
