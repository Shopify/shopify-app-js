# Changelog

## 8.0.11

### Patch Changes

- Updated dependencies [3306b67]
  - @shopify/shopify-api@15.3.0
  - @shopify/shopify-app-session-storage@7.0.9
  - @shopify/shopify-app-session-storage-memory@8.0.9

## 8.0.10

### Patch Changes

- Updated dependencies [e4aa34c]
- Updated dependencies [30a321c]
  - @shopify/shopify-api@15.2.0
  - @shopify/shopify-app-session-storage@7.0.8
  - @shopify/shopify-app-session-storage-memory@8.0.8

## 8.0.9

### Patch Changes

- Updated dependencies [74c1d3a]
- Updated dependencies [74c1d3a]
- Updated dependencies [74c1d3a]
  - @shopify/shopify-api@15.1.5
  - @shopify/shopify-app-session-storage@7.0.7
  - @shopify/shopify-app-session-storage-memory@8.0.7

## 8.0.8

### Patch Changes

- 3b47bf4: Harden methods that verify an admin id token.
- Updated dependencies [3b47bf4]
  - @shopify/shopify-api@15.1.4
  - @shopify/shopify-app-session-storage@7.0.6
  - @shopify/shopify-app-session-storage-memory@8.0.6

## 8.0.7

### Patch Changes

- Updated dependencies [184b467]
  - @shopify/shopify-api@15.1.3
  - @shopify/shopify-app-session-storage@7.0.5
  - @shopify/shopify-app-session-storage-memory@8.0.5

## 8.0.6

### Patch Changes

- Updated dependencies [2134336]
  - @shopify/shopify-api@15.1.2
  - @shopify/shopify-app-session-storage@7.0.4
  - @shopify/shopify-app-session-storage-memory@8.0.4

## 8.0.5

### Patch Changes

- Updated dependencies [4893aae]
  - @shopify/shopify-api@15.1.1
  - @shopify/shopify-app-session-storage@7.0.3
  - @shopify/shopify-app-session-storage-memory@8.0.3

## 8.0.4

### Patch Changes

- Updated dependencies [f07e218]
  - @shopify/shopify-api@15.1.0
  - @shopify/shopify-app-session-storage@7.0.2
  - @shopify/shopify-app-session-storage-memory@8.0.2

## 8.0.3

### Patch Changes

- Updated dependencies [79671d2]
  - @shopify/shopify-api@15.0.1
  - @shopify/shopify-app-session-storage@7.0.1
  - @shopify/shopify-app-session-storage-memory@8.0.1

## 8.0.2

### Patch Changes

- Updated dependencies [d641a62]
  - @shopify/shopify-api@15.0.0
  - @shopify/shopify-app-session-storage@7.0.0
  - @shopify/shopify-app-session-storage-memory@8.0.0

## 8.0.1

### Patch Changes

- 8689457: Redact OAuth credentials from HTTP debug logs. When debug-level logging is enabled, OAuth token request bodies are no longer written to the log, and credential headers (`Authorization`, `Cookie`, `Set-Cookie`, `X-Shopify-Access-Token`, `Shopify-Storefront-Private-Token`, `X-Shopify-Storefront-Access-Token`) are replaced with `****`. This comes from `@shopify/shopify-api` and applies to every API client this package creates.
- Updated dependencies [8689457]
  - @shopify/shopify-api@14.0.1
  - @shopify/shopify-app-session-storage@6.0.1
  - @shopify/shopify-app-session-storage-memory@7.0.1

## 8.0.0

### Major Changes

- 9fec7af: Require Node.js 22 or later. Node.js 20 is no longer supported. Upgrade your runtime to Node.js 22 or newer before updating.
- 493094d: Tighten the public GraphQL client types for better type safety and editor hints.

  - `ResponseErrors.graphQLErrors` is now typed as `GraphQLError[]` (with `message`, `locations`, `path`, and error `extensions`) instead of `any[]`. A new `GraphQLError` type is exported.
  - `GQLExtensions` now documents the Admin `cost`/`throttleStatus` and Storefront `context` shapes, while keeping a permissive index signature so any other extension key still works.
  - `RequestOptions` fields are now `readonly`.

  These types are re-exported or surfaced by `@shopify/admin-api-client`, `@shopify/storefront-api-client`, `@shopify/shopify-api`, `@shopify/shopify-app-remix`, `@shopify/shopify-app-react-router`, and `@shopify/shopify-app-express`, so the change flows through to those packages too.

  This is marked as a major out of caution, but it is very unlikely to affect an app in a meaningful way: the extension types keep a permissive index signature, so existing property access keeps working, and most callers only gain better autocomplete. The main things a strict compiler could flag are reassigning `readonly` `RequestOptions` fields, or reading non-standard properties off a `graphQLErrors` entry.

- b1bcc27: Harden App Proxy validation.

  As a result of this change An OAuth callback route can throw different errors for invalid URLs. This is technically a breaking change, but it's unlikely consumers are affected by this.

### Minor Changes

- 527133c: Add support for expiring offline access tokens. Offline access tokens can now expire, and this package can request them at install and automatically refresh them before they expire, so merchants don't need to re-authenticate.

  This is behind a new `expiringOfflineAccessTokens` future flag and is **off by default**, so existing apps are unaffected until they opt in.

  - When enabled, the OAuth callback requests an expiring offline token, and `validateAuthenticatedSession` refreshes the offline token before use when it is expired or within 5 minutes of expiring.
  - A new `shopify.ensureValidOfflineSession(shop)` helper loads an offline session and refreshes its token if needed. Use it from work that does not pass through `validateAuthenticatedSession` (webhook handlers, fulfillment services, cron jobs, queues). It throws if called while the flag is off, so a misconfigured app fails loudly instead of silently skipping refresh.

  ## How to migrate

  ### 1. Update your dependencies

  Update `@shopify/shopify-app-express`, `@shopify/shopify-api`, and your session storage package to the latest version.

  ### 2. Make sure your session storage persists refresh tokens

  The refresh token is stored on the session, so your session storage must persist the `refreshToken` and `refreshTokenExpires` fields. The official adapters added these fields in the versions that support expiring tokens; follow the migration notes in each adapter's README when you update:

  - [SQLite](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/session-storage/shopify-app-session-storage-sqlite)
  - [MySQL](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/session-storage/shopify-app-session-storage-mysql)
  - [PostgreSQL](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/session-storage/shopify-app-session-storage-postgresql)
  - [Prisma](https://github.com/Shopify/shopify-app-js/tree/main/packages/apps/session-storage/shopify-app-session-storage-prisma)

  The SQL-based adapters add the columns automatically through their migrations. Prisma requires a schema change and a migration (see its README). If you use a custom session storage, add the two fields to your schema.

  ### 3. Enable the future flag

  ```diff
    import { shopifyApp } from "@shopify/shopify-app-express";
    import { SQLiteSessionStorage } from "@shopify/shopify-app-session-storage-sqlite";

    const shopify = shopifyApp({
      api: {
        // ...
      },
      auth: {
        path: "/api/auth",
        callbackPath: "/api/auth/callback",
      },
      webhooks: {
        path: "/api/webhooks",
      },
  +   future: {
  +     expiringOfflineAccessTokens: true,
  +   },
      sessionStorage: new SQLiteSessionStorage(DB_PATH),
    });
  ```

  ### 4. Refresh the token in background work

  Requests that flow through `validateAuthenticatedSession` refresh the offline token automatically. Work that does not (webhook handlers, cron jobs, queues) should load the offline session through the new helper:

  ```diff
  - const sessionId = shopify.api.session.getOfflineId(shop);
  - const session = await shopify.config.sessionStorage.loadSession(sessionId);
  + const session = await shopify.ensureValidOfflineSession(shop);

    const client = new shopify.api.clients.Graphql({ session });
  ```

  ### How existing installs pick up expiring tokens

  New installs get an expiring offline token automatically from the OAuth callback, so there's nothing extra to do.

  Existing installs keep their current non-expiring token until the next OAuth. This package uses the OAuth code flow, so a token is only re-minted when the app goes through OAuth again (not on a normal page load). `ensureValidOfflineSession` will not upgrade a non-expiring token either, since it has no refresh token and no expiry. The token converts to an expiring one the next time the app re-authenticates.

- 514040e: Add token exchange authentication support for embedded apps, behind the `tokenExchange` future flag.

  When enabled, embedded apps get access tokens via [token exchange](https://github.com/Shopify/shopify-app-js/blob/main/packages/apps/shopify-app-express/docs/reference/guides/token-exchange.md) instead of the OAuth redirect flow: on load, App Bridge provides a short-lived session token that the app exchanges with Shopify for an API access token. This removes the redirect flicker the Auth Code flow causes on load. Non-embedded apps, and apps with the flag off, continue to use the Auth Code flow. (Auth Code flow and token exchange are both OAuth flows.)

  **Requirements:** the app must be embedded (`isEmbeddedApp: true`), use [Shopify managed installation](https://shopify.dev/docs/apps/auth/installation), and load [App Bridge](https://shopify.dev/docs/api/app-bridge-library) on the frontend. Enabling the flag on a non-embedded app throws at startup.

  **Enabling it:**

  ```diff
    const shopify = shopifyApp({
      api: {/* ... */},
      auth: {path: '/api/auth', callbackPath: '/api/auth/callback'},
      webhooks: {path: '/api/webhooks'},
  +   future: {
  +     tokenExchange: true,
  +   },
  +   hooks: {
  +     afterAuth: async ({session}) => {
  +       await shopify.registerWebhooks({session});
  +     },
  +   },
    });
  ```

  **What changes when enabled:**

  - `validateAuthenticatedSession` uses token exchange for embedded apps (decided once, up front: token exchange when the flag is on and the app is embedded, otherwise the Auth Code flow).
  - Fetch requests with a missing or stale session token get a `401` with the `X-Shopify-Retry-Invalid-Session-Request` header, so App Bridge fetches a fresh token and retries.
  - Document requests with a missing or stale session token render App Bridge, which fetches a fresh token and reloads. No top-level OAuth redirect.
  - The OAuth routes (`auth.begin` / `auth.callback`) are not used and return an error if called.
  - Revoked (but unexpired) tokens are not re-authenticated automatically. Handle a `401` from the Admin API by retrying the request (which triggers a fresh exchange) or re-authenticating. Expired tokens are handled automatically.

  This also adds a `hooks.afterAuth` config option and a `shopify.registerWebhooks({session})` helper for registering webhooks outside the OAuth callback.

  Builds on the original work by [@mrmarufpro](https://github.com/mrmarufpro) in [#3097](https://github.com/Shopify/shopify-app-js/pull/3097). Thank you for contributing this.

### Patch Changes

- bedcfa6: Fix server crash when Shopify returns 5xx errors during session token validation.

  `validateAuthenticatedSession` now catches non-401 HTTP errors thrown by `hasValidAccessToken` (e.g. 503 Service Unavailable) and treats them as an invalid session, redirecting to re-authentication instead of crashing the server with an unhandled promise rejection.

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
  - @shopify/shopify-app-session-storage-memory@7.0.0

## 7.0.1

### Patch Changes

- ea80610: Updated webhook documentation to steer developers toward app-specific subscriptions and clearly label shop-specific APIs.
- Updated dependencies [9264a64]
- Updated dependencies [e510582]
- Updated dependencies [832fad0]
- Updated dependencies [6c95ae1]
- Updated dependencies [e4db082]
- Updated dependencies [7ec655a]
  - @shopify/shopify-api@13.1.0
  - @shopify/shopify-app-session-storage@5.0.1
  - @shopify/shopify-app-session-storage-memory@6.0.1

## 7.0.0

### Major Changes

- 0d4a3f7: Updated `express` from v4 to v5 and `@types/express` from v4 to v5.

  **Breaking changes for consumers of `@shopify/shopify-app-express`:**
  - `express` has been moved from `dependencies` to `peerDependencies`. You must install `express@^5.0.0` directly in your project.
  - Express 5 requires Node.js >= 18 (this package already requires >= 20).
  - If you use wildcard route patterns, update them for Express 5 syntax. `app.use()` already matches all subpaths, so the `/*` suffix is unnecessary:
    - `app.use('/api/*', ...)` → `app.use('/api', ...)`
    - `app.use('/*', ...)` → `app.use('/', ...)`
    - For `app.get`/`app.post` routes, wildcards must be named: `app.get('/api/*path', ...)`
  - `req.body` now defaults to `undefined` (was `{}` in v4) when no body-parser middleware is applied. Ensure you use `express.json()`, `express.text()`, or similar middleware before accessing `req.body`.
  - `req.query` is now read-only and uses the `querystring` parser by default instead of `qs`. Nested object query parameters are no longer parsed by default.
  - See the [Express 5 migration guide](https://expressjs.com/en/guide/migrating-5.html) for the full list of changes.

  Added a null guard in `graphqlProxy` to handle `req.body` being `undefined`.

- 78c8968: **BREAKING CHANGE**: Removed `customShopDomains` configuration parameter. Use `domainTransformations` instead, which provides both validation and transformation capabilities.

  The `SHOP_CUSTOM_DOMAIN` environment variable is no longer supported.

  **Migration Guide**:

  If you were using `customShopDomains` for validation only:

  ```typescript
  // Before
  shopifyApi({
    customShopDomains: ['custom\.domain\.com'],
  });

  // After
  shopifyApi({
    domainTransformations: [
      {
        match: /^([a-zA-Z0-9][a-zA-Z0-9-_]*)\.custom\.domain\.com$/,
        transform: '$1.custom.domain.com',
      },
    ],
  });
  ```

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
  - @shopify/shopify-app-session-storage-memory@6.0.0

## 6.0.5

### Patch Changes

- Updated dependencies [60dc5ce]
- Updated dependencies [0fa5ef7]
  - @shopify/shopify-api@12.3.0
  - @shopify/shopify-app-session-storage@4.0.5
  - @shopify/shopify-app-session-storage-memory@5.0.5

## 6.0.4

### Patch Changes

- Updated dependencies [a6a13bf]
- Updated dependencies [f1af47e]
  - @shopify/shopify-api@12.2.0
  - @shopify/shopify-app-session-storage@4.0.4
  - @shopify/shopify-app-session-storage-memory@5.0.4

## 6.0.3

### Patch Changes

- Updated dependencies [98f1be9]
  - @shopify/shopify-api@12.1.2
  - @shopify/shopify-app-session-storage@4.0.3
  - @shopify/shopify-app-session-storage-memory@5.0.3

## 6.0.2

### Patch Changes

- Updated dependencies [b3716f8]
  - @shopify/shopify-api@12.1.1
  - @shopify/shopify-app-session-storage@4.0.2
  - @shopify/shopify-app-session-storage-memory@5.0.2

## 6.0.1

### Patch Changes

- Updated dependencies [a6c4fed]
  - @shopify/shopify-api@12.1.0
  - @shopify/shopify-app-session-storage@4.0.1
  - @shopify/shopify-app-session-storage-memory@5.0.1

## 6.0.0

### Major Changes

- 6529697: The `LATEST_API_VERSION` and `RELEASE_CANDIDATE_API_VERSION` constants have been removed from the package. The `apiVersion` parameter is now **required** in the `shopifyApp` configuration.

  We are making this change to ensure the API versions do not change without the developer explicitly opting into the new version. This removes the potential for apps to break unexpectedly and should reduce overall maintenance.

  ### Migration Steps

  **Before:**

  ```typescript
  import {shopifyApp} from '@shopify/shopify-app-express';
  import {LATEST_API_VERSION} from '@shopify/shopify-api';

  const shopify = shopifyApp({
    api: {
      apiVersion: LATEST_API_VERSION,
      // ...
    },
    // ...
  });
  ```

  **After:**

  ```typescript
  import {shopifyApp} from '@shopify/shopify-app-express';
  import {ApiVersion} from '@shopify/shopify-api';

  const shopify = shopifyApp({
    api: {
      apiVersion: ApiVersion.July25,
      // ...
    },
    // ...
  });
  ```

### Patch Changes

- 79b2fbe: Swap semver package for compare-versions package. Compare versions is a lighter weight and suits the packages needs just fine
- e9f8dc0: Remove cookie-parser as a dependency since it's no longer used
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
  - @shopify/shopify-app-session-storage-memory@5.0.0

## 5.0.20

### Patch Changes

- Updated dependencies [818450f]
  - @shopify/shopify-api@11.14.1
  - @shopify/shopify-app-session-storage@3.0.20
  - @shopify/shopify-app-session-storage-memory@4.0.20

## 5.0.19

### Patch Changes

- e298a0c: Fix issue with missing sourcemaps
- Updated dependencies [447348f]
- Updated dependencies [3d9457f]
- Updated dependencies [e298a0c]
- Updated dependencies [25bf95f]
  - @shopify/shopify-api@11.14.0
  - @shopify/shopify-app-session-storage@3.0.19
  - @shopify/shopify-app-session-storage-memory@4.0.19

## 5.0.18

### Patch Changes

- Updated dependencies [6aed7c0]
- Updated dependencies [5926c00]
- Updated dependencies [cbe1c10]
- Updated dependencies [b05d09b]
- Updated dependencies [f8da2d3]
  - @shopify/shopify-api@11.13.0
  - @shopify/shopify-app-session-storage@3.0.18
  - @shopify/shopify-app-session-storage-memory@4.0.18

## 5.0.17

### Patch Changes

- 981c948: Update directory path
- Updated dependencies [7a076ac]
- Updated dependencies [ecacdf3]
- Updated dependencies [981c948]
  - @shopify/shopify-api@11.12.0
  - @shopify/shopify-app-session-storage-memory@4.0.17
  - @shopify/shopify-app-session-storage@3.0.17

## 5.0.16

### Patch Changes

- 4adbc2b: # Generate Provenance Statements

  This changes no functionality.

  The provenance attestation is established by publicly providing a link to a package's source code and build instructions from the build environment. This allows developers to verify where and how your package was built before they download it.

  Learn more about [npm provenance](https://docs.npmjs.com/generating-provenance-statements#about-npm-provenance)
  - @shopify/shopify-api@11.11.1
  - @shopify/shopify-app-session-storage@3.0.16
  - @shopify/shopify-app-session-storage-memory@4.0.16

## 5.0.15

### Patch Changes

- Updated dependencies [ea406d3]
  - @shopify/shopify-api@11.11.0
  - @shopify/shopify-app-session-storage@3.0.15
  - @shopify/shopify-app-session-storage-memory@4.0.15

## 5.0.14

### Patch Changes

- 9c1dac6: Updated `semver` dependencies
- 7bb22bc: fix Shopify internal local app development
- Updated dependencies [7bb22bc]
- Updated dependencies [85b4fb8]
  - @shopify/shopify-api@11.10.0
  - @shopify/shopify-app-session-storage@3.0.14
  - @shopify/shopify-app-session-storage-memory@4.0.14

## 5.0.13

### Patch Changes

- b83364c: Updated `semver` dependencies
- Updated dependencies [7aaa0a8]
- Updated dependencies [86a1df6]
  - @shopify/shopify-api@11.9.0
  - @shopify/shopify-app-session-storage@3.0.13
  - @shopify/shopify-app-session-storage-memory@4.0.13

## 5.0.12

### Patch Changes

- Updated dependencies [7ff4467]
  - @shopify/shopify-api@11.8.1
  - @shopify/shopify-app-session-storage@3.0.12
  - @shopify/shopify-app-session-storage-memory@4.0.12

## 5.0.11

### Patch Changes

- e38c710: Change common logs from info level to debug
- Updated dependencies [54eb408]
- Updated dependencies [a573a6c]
- Updated dependencies [409597b]
- Updated dependencies [89d803e]
  - @shopify/shopify-api@11.8.0
  - @shopify/shopify-app-session-storage@3.0.11
  - @shopify/shopify-app-session-storage-memory@4.0.11

## 5.0.10

### Patch Changes

- 6b71f39: Updated `express` dependencies
- Updated dependencies [6b71f39]
- Updated dependencies [6681802]
- Updated dependencies [dc6b8ad]
  - @shopify/shopify-api@11.7.0
  - @shopify/shopify-app-session-storage@3.0.10
  - @shopify/shopify-app-session-storage-memory@4.0.10

## 5.0.9

### Patch Changes

- Updated dependencies [6910d3d]
  - @shopify/shopify-api@11.6.1
  - @shopify/shopify-app-session-storage@3.0.9
  - @shopify/shopify-app-session-storage-memory@4.0.9

## 5.0.8

### Patch Changes

- 2e396f3: Updated `express` dependencies
- 0b3526d: Updated `cookie-parser` dependencies
- 5efb3a2: Updated `express` dependencies
- 2faad6c: Changing common connection logs from info level to debug to avoid spam
- Updated dependencies [50634c0]
- Updated dependencies [59896e3]
- Updated dependencies [2e396f3]
- Updated dependencies [5efb3a2]
- Updated dependencies [cd0b3e1]
- Updated dependencies [bad62cc]
- Updated dependencies [10f4fd0]
- Updated dependencies [5c01460]
  - @shopify/shopify-api@11.6.0
  - @shopify/shopify-app-session-storage@3.0.8
  - @shopify/shopify-app-session-storage-memory@4.0.8

## 5.0.7

### Patch Changes

- Updated dependencies [18ee7e2]
- Updated dependencies [6bda2fc]
- Updated dependencies [7a2e78a]
  - @shopify/shopify-api@11.5.0
  - @shopify/shopify-app-session-storage@3.0.7
  - @shopify/shopify-app-session-storage-memory@4.0.7

## 5.0.6

### Patch Changes

- Updated dependencies [323bef3]
- Updated dependencies [fb48795]
  - @shopify/shopify-api@11.4.1
  - @shopify/shopify-app-session-storage@3.0.6
  - @shopify/shopify-app-session-storage-memory@4.0.6

## 5.0.5

### Patch Changes

- Updated dependencies [4e143ec]
- Updated dependencies [4a1ffad]
- Updated dependencies [a426889]
- Updated dependencies [8e61a39]
  - @shopify/shopify-api@11.4.0
  - @shopify/shopify-app-session-storage@3.0.5
  - @shopify/shopify-app-session-storage-memory@4.0.5

## 5.0.4

### Patch Changes

- Updated dependencies [cf8cc7c]
- Updated dependencies [e944c72]
- Updated dependencies [e9b4f22]
- Updated dependencies [8f92455]
  - @shopify/shopify-api@11.3.0
  - @shopify/shopify-app-session-storage@3.0.4
  - @shopify/shopify-app-session-storage-memory@4.0.4

## 5.0.3

### Patch Changes

- Updated dependencies [05fb23d]
- Updated dependencies [192cc6b]
- Updated dependencies [06793fb]
- Updated dependencies [3a0a3d4]
- Updated dependencies [1aa226b]
- Updated dependencies [3cf3c56]
  - @shopify/shopify-api@11.2.0
  - @shopify/shopify-app-session-storage@3.0.3
  - @shopify/shopify-app-session-storage-memory@4.0.3

## 5.0.2

### Patch Changes

- Updated dependencies [1de1f15]
- Updated dependencies [ea7c05d]
  - @shopify/shopify-api@11.1.0
  - @shopify/shopify-app-session-storage@3.0.2
  - @shopify/shopify-app-session-storage-memory@4.0.2

## 5.0.1

### Patch Changes

- Updated dependencies [58fb360]
- Updated dependencies [8eafd2b]
  - @shopify/shopify-api@11.0.1
  - @shopify/shopify-app-session-storage@3.0.1
  - @shopify/shopify-app-session-storage-memory@4.0.1

## 5.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- 36e3c62: Add support for Node 22.

### Patch Changes

- 94bb896: Bump semver from 7.6.0 to 7.6.2
- Updated dependencies [d9f2601]
- Updated dependencies [92b6772]
- Updated dependencies [b5a4735]
- Updated dependencies [a42efff]
- Updated dependencies [9749f45]
- Updated dependencies [36e3c62]
- Updated dependencies [6970109]
  - @shopify/shopify-api@11.0.0
  - @shopify/shopify-app-session-storage@3.0.0
  - @shopify/shopify-app-session-storage-memory@4.0.0

## 4.1.6

### Patch Changes

- 637c6c3: This `scopes` field on the API config object is now optional. If your app is using the new [managed install flow](https://shopify.dev/docs/apps/auth/installation), it is now recommended you omit the `scopes` property from the config object.
- Updated dependencies [379206c]
- Updated dependencies [65325b8]
- Updated dependencies [637c6c3]
- Updated dependencies [a8d4b3e]
- Updated dependencies [6f1a98e]
- Updated dependencies [61576be]
- Updated dependencies [379206c]
  - @shopify/shopify-api@10.0.0
  - @shopify/shopify-app-session-storage-memory@3.0.5
  - @shopify/shopify-app-session-storage@2.1.5

## 4.1.5

### Patch Changes

- Updated dependencies [16f52ee]
- Updated dependencies [8c97e8a]
  - @shopify/shopify-api@9.7.2
  - @shopify/shopify-app-session-storage@2.1.4
  - @shopify/shopify-app-session-storage-memory@3.0.4

## 4.1.4

### Patch Changes

- 4aa4b59: Bump shopify-api to v9.6.0
- 883fe7b: Bumps @shopify/shopify-api to v9.6.2
- 753d406: Update @shopify/shopify-api to v9.7.1
- Updated dependencies [4aa4b59]
- Updated dependencies [883fe7b]
- Updated dependencies [753d406]
  - @shopify/shopify-app-session-storage-memory@3.0.3
  - @shopify/shopify-app-session-storage@2.1.3

## 4.1.3

### Patch Changes

- ee3c852: increase max body size to 500kb
- 3938adc: Update shopify-api-js to v9.5
- c6c975f: Update @shopify/shopify-api to 9.5.1
- Updated dependencies [3938adc]
- Updated dependencies [c6c975f]
  - @shopify/shopify-app-session-storage-memory@3.0.2
  - @shopify/shopify-app-session-storage@2.1.2

## 4.1.2

### Patch Changes

- 6deb1bd: Updated dependency on `semver`

## 4.1.1

### Patch Changes

- b1ddc74: Return a 403 with X-Shopify headers on XHR requests for non-embedded apps, instead of a 302. The 302 ran into CORS errors and always failed.

  These requests will return the following headers:
  - `X-Shopify-Api-Request-Failure-Reauthorize`: `1`
  - `X-Shopify-Api-Request-Failure-Reauthorize-Url`: <URL>

- 02a8341: Updated dependency on `@shopify/shopify-api` to 9.3.1
- 321d6a4: Update @shopify/shopify-api to 9.3.2
- Updated dependencies [02a8341]
- Updated dependencies [321d6a4]
  - @shopify/shopify-app-session-storage-memory@3.0.1
  - @shopify/shopify-app-session-storage@2.1.1

## 4.1.0

### Minor Changes

- 64e0246: Update shopify-api version to 9.2.0

### Patch Changes

- f5742c1: Updated dependency on `@shopify/shopify-api`
- Updated dependencies [f5742c1]
- Updated dependencies [64e0246]
  - @shopify/shopify-app-session-storage-memory@3.0.0
  - @shopify/shopify-app-session-storage@2.1.0

## 4.0.1

### Patch Changes

- b4eeb24: Improved and simplified package.json dependencies
- b998c30: Bump shopify-api version from 9.0.1 to 9.0.2
- d8f8436: Replaced query() internal call in the GraphQL client with request()
- Updated dependencies [b4eeb24]
- Updated dependencies [b998c30]
  - @shopify/shopify-app-session-storage-memory@2.0.4
  - @shopify/shopify-app-session-storage@2.0.4

## 4.0.0

### Major Changes

- d3e4b5e: Updated `@shopify/shopify-api` to the latest major version. Please follow [the v9 migration guide](../shopify-api/docs/migrating-to-v9.md) to update your app.

### Patch Changes

- Updated dependencies [d3e4b5e]
  - @shopify/shopify-app-session-storage-memory@2.0.3
  - @shopify/shopify-app-session-storage@2.0.3

## 3.0.2

### Patch Changes

- 3685bd4: Bump shopify-api to ^8.1.1
- Updated dependencies [3685bd4]
  - @shopify/shopify-app-session-storage-memory@2.0.2
  - @shopify/shopify-app-session-storage@2.0.2

## 3.0.1

### Patch Changes

- 6d12840: Updating dependencies on @shopify/shopify-api
- Updated dependencies [6d12840]
  - @shopify/shopify-app-session-storage-memory@2.0.1
  - @shopify/shopify-app-session-storage@2.0.1

## 3.0.0

### Major Changes

- f837060: **Removed support for Node 14**

  Node 14 has reached its [EOL](https://endoflife.date/nodejs), and dependencies to this package no longer work on Node 14.
  Because of that, we can no longer support that version.

  If your app is running on Node 14, you'll need to update to a more recent version before upgrading this package.

  This upgrade does not require any code changes.

#### Changes to the `ShopifyApp` type

Previously, the `ShopifyApp` type accepted 2 generic types: the REST resources and the session storage class.
In v3, that type accepts 1 generic: the params given to the `shopifyApp()` function, which contains both of the previous types, and more.

Apps shouldn't need to use that type directly since `shopifyApp()` is able to extract the types from the parameters it's given.
If you need to explicitly set those generics, you'll need to use the `AppConfigParams` type.

<details>
<summary>See an example</summary>

Before:

```ts
import {ShopifyApp} from '@shopify/shopify-app-express';
import {restResources} from '@shopify/shopify-api/rest/admin/2023-10';
import {MemorySessionStorage} from '@shopify/shopify-app-session-storage-memory';

const myVariable: ShopifyApp<typeof restResources, MemorySessionStorage>;
```

After:

```ts
import {ShopifyApp, AppConfigParams} from '@shopify/shopify-app-express';
import {restResources} from '@shopify/shopify-api/rest/admin/2023-10';
import {MemorySessionStorage} from '@shopify/shopify-app-session-storage-memory';

const myVariable: ShopifyApp<
  AppConfigParams<typeof restResources, MemorySessionStorage>
>;
```

</details>

### Patch Changes

- a69d6fc: Updating dependency on @shopify/shopify-api to v.8.0.1
- Updated dependencies [f837060]
- Updated dependencies [a69d6fc]
  - @shopify/shopify-app-session-storage@2.0.0
  - @shopify/shopify-app-session-storage-memory@2.0.0

## 2.2.4

### Patch Changes

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage-memory@1.0.13
  - @shopify/shopify-app-session-storage@1.1.10

## 2.2.3

### Patch Changes

- 5b862fe: Upgraded shopify-api dependency to 7.6.0
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage-memory@1.0.12
  - @shopify/shopify-app-session-storage@1.1.9

## 2.2.2

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage-memory@1.0.11
  - @shopify/shopify-app-session-storage@1.1.8

## 2.2.1

### Patch Changes

- 0c46a39: Fixing CSP header for internal Shopify use
- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage-memory@1.0.10
  - @shopify/shopify-app-session-storage@1.1.7

## 2.2.0

### Minor Changes

- 32296d7: Update @shopify/shopify-api dependency to 7.5.0

### Patch Changes

- Updated dependencies [32296d7]
  - @shopify/shopify-app-session-storage-memory@1.0.9
  - @shopify/shopify-app-session-storage@1.1.6

## 2.1.4

### Patch Changes

- 93e9126: Updating @shopify/shopify-api dependency
- Updated dependencies [93e9126]
  - @shopify/shopify-app-session-storage-memory@1.0.8
  - @shopify/shopify-app-session-storage@1.1.5

## 2.1.3

### Patch Changes

- bf91be6: [Internal] Improved tracking of GraphQL calls made by the package
- b3453ff: Bumping @shopify/shopify-api dependency to latest version
- Updated dependencies [b3453ff]
  - @shopify/shopify-app-session-storage-memory@1.0.7
  - @shopify/shopify-app-session-storage@1.1.4

## 2.1.2

### Patch Changes

- 2f10cdd: Bumps [semver](https://github.com/npm/node-semver) from 7.5.0 to 7.5.1. See `semver`'s [release notes](https://github.com/npm/node-semver/releases) for more details.

## 2.1.1

### Patch Changes

- f8978a5: Add `X-Shopify-Api-Request-Failure-Reauthorize` and `X-Shopify-Api-Request-Failure-Reauthorize-Url` to `Access-Control-Expose-Headers` when redirecting using headers via App Bridge.
- 553fd67: Respond with 410 to OAuth requests that are initiated by a bot, using bot detection mechanism introduced in 7.1.0 of API library.
- f40fede: Bumps [semver](https://github.com/npm/node-semver) from 7.4.0 to 7.5.0. See semver [changelog](https://github.com/npm/node-semver/blob/main/CHANGELOG.md) for more details.
- 1d007e8: Bumps [@shopify/shopify-api](../shopify-api) from 7.0.0 to 7.1.0. See `@shopify/shopify-api`'s [changelog](../shopify-api/CHANGELOG.md) for more details.
- Updated dependencies [e1d4f4f]
- Updated dependencies [1d007e8]
  - @shopify/shopify-app-session-storage@1.1.3
  - @shopify/shopify-app-session-storage-memory@1.0.6

## 2.1.0

### Minor Changes

- bdfd30b: Add redirectOutOfApp function to shopifyApp object, which allows apps to redirect out of the app (e.g. for OAuth or billing) regardless of how the request was set up

## 2.0.0

### Major Changes

- 814a9c1: Bump @shopify/shopify-api from 6.2.0 to 7.0.0. See [changelog](../shopify-api/CHANGELOG.md) for details.

  ⚠️ [Breaking] Refer to the [6 to 7 migration guide](../shopify-api/docs/migrating-to-v7.md) for more details on how the `.api` property returned by `shopifyApp` may be impacted by this release of the API library.

  ⚠️ [Breaking] If your app is using the logging methods of the `.config.logger` property returned by `shopifyApp`, it is no longer `async`.

### Patch Changes

- 49cdf3f: Bump semver from 7.3.8 to 7.4.0. See [changelog](https://github.com/npm/node-semver/blob/main/CHANGELOG.md) for details.
- Updated dependencies [e4f3415]
  - @shopify/shopify-app-session-storage-memory@1.0.5
  - @shopify/shopify-app-session-storage@1.1.2

## 1.2.2

### Patch Changes

- Updated dependencies [97346b3]
  - @shopify/shopify-app-session-storage@1.1.1
  - @shopify/shopify-app-session-storage-memory@1.0.4

## 1.2.1

### Patch Changes

- 719f289: Attempt to set shop from token, if present and if no shop param provided or no session found in database. Fixes #94
- e0fddde: ensureInstalledOnShop - catch error if host param is missing, return 400. Fixes #81

## 1.2.0

### Minor Changes

- becc305: Migrations capabilities that can handle persistence changes for all session storage implementations

### Patch Changes

- b20b498: Bump supertest to 6.3.3
- 8a4be18: Bump to Mongodb 5.0.0
- b699a5b: Bump mongodb to 4.13.0
- b6501b0: Bump typescript to 4.9.5
- 348b5af: Bump @ypes/pg to 8.6.6
- cf34f7d: Bump @types/express to 4.17.16
- Updated dependencies [b6501b0]
- Updated dependencies [becc305]
  - @shopify/shopify-app-session-storage-memory@1.0.3
  - @shopify/shopify-app-session-storage@1.1.0

## 1.1.0

### Minor Changes

- 222b755: Updating @shopify/shopify-api to v6.1.0

### Patch Changes

- Updated dependencies [222b755]
  - @shopify/shopify-app-session-storage@1.0.2
  - @shopify/shopify-app-session-storage-memory@1.0.2

## 1.0.2

### Patch Changes

- 1eccbd6: Gracefully handle session errors in validateAuthenticatedSession
- 1eccbd6: Check if session is valid before embedding into the Shopify Admin
- 866b50c: Update dependencies on shopify-api v6.0.2
- Updated dependencies [866b50c]
  - @shopify/shopify-app-session-storage@1.0.1
  - @shopify/shopify-app-session-storage-memory@1.0.1

## 1.0.1

### Patch Changes

- d72952e: Allow both online and offline tokens with a single package instance

## 1.0.0

### Major Changes

- Initial public release of @shopify/shopify-app-express
