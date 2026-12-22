# @shopify/shopify-app-remix

## 6.0.11

### Patch Changes

- Updated dependencies [3306b67]
  - @shopify/shopify-api@15.3.0
  - @shopify/shopify-app-session-storage@7.0.9

## 6.0.10

### Patch Changes

- Updated dependencies [e4aa34c]
- Updated dependencies [30a321c]
  - @shopify/shopify-api@15.2.0
  - @shopify/shopify-app-session-storage@7.0.8

## 6.0.9

### Patch Changes

- 74c1d3a: Improve redaction:

  - `authenticate.admin` no longer writes the session token to debug logs. The log entry now shows only whether the token came from the `Authorization` header or the `id_token` search param.

- 74c1d3a: Misc changes:

  - Embedded apps now always send a `Content-Security-Policy` `frame-ancestors` header. When a request has no valid `shop`, only the Shopify admin can frame the page, and a `Content-Security-Policy` your app has already set on the response is kept.
  - `boundary.error` now shows the body of a `Response` your app throws as plain text instead of HTML. If you relied on it to render HTML from a thrown response, render that HTML in your own `ErrorBoundary`.

- Updated dependencies [74c1d3a]
- Updated dependencies [74c1d3a]
- Updated dependencies [74c1d3a]
  - @shopify/shopify-api@15.1.5
  - @shopify/shopify-app-session-storage@7.0.7

## 6.0.8

### Patch Changes

- 63d1b89: Harden `authenticate.pos`
- Updated dependencies [3b47bf4]
  - @shopify/shopify-api@15.1.4
  - @shopify/shopify-app-session-storage@7.0.6

## 6.0.7

### Patch Changes

- Updated dependencies [184b467]
  - @shopify/shopify-api@15.1.3
  - @shopify/shopify-app-session-storage@7.0.5

## 6.0.6

### Patch Changes

- Updated dependencies [2134336]
  - @shopify/shopify-api@15.1.2
  - @shopify/shopify-app-session-storage@7.0.4

## 6.0.5

### Patch Changes

- ecbcb1b: Fix `authenticate.webhook` returning a 500 for uninstalled shops when expiring offline access tokens are enabled. If the refresh token is no longer active, the webhook now gets a context without a session, so `app/uninstalled` and compliance handlers can run.

## 6.0.4

### Patch Changes

- 4893aae: Updated `@parcel/watcher`, ` isbot`, ` lossless-json`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies

  Update `mongodb` to ^7.8.0 to fix CVE-2026-119179 and SRV host-name validation. MongoDB server 4.4 or newer is required. The driver no longer applies `timeoutMS` or `timeoutMode`; use per-stage timeouts instead.

- Updated dependencies [4893aae]
  - @shopify/shopify-api@15.1.1
  - @shopify/shopify-app-session-storage@7.0.3

## 6.0.3

### Patch Changes

- f25dcf8: Fix broken code examples in the reference docs. Examples now parse and match the package APIs: removed stray parentheses and fixed unbalanced braces, declared variables before using them (`session`, `topic`), added missing `await`s on `authenticate.*`, `admin.graphql` and `shopify.login`, and added missing imports (`GraphqlQueryError`, `unauthenticated`, loader/action types and React hooks). React Router examples no longer import `json`, which React Router v7 doesn't export: loaders and actions return plain objects, use `data()` to set a status, and use `Response.json()` for responses passed to `cors()`. This change updates documentation only; runtime behavior is unchanged.
- 1ce03cd: Reject invalid admin session-token destination and issuer claims through the existing invalid-token response path before loading sessions or exchanging tokens. Checkout tokens no longer cause `TypeError: Invalid URL` in `authenticate.admin`; public checkout authentication is unchanged.
- Updated dependencies [f07e218]
  - @shopify/shopify-api@15.1.0
  - @shopify/shopify-app-session-storage@7.0.2

## 6.0.2

### Patch Changes

- Updated dependencies [79671d2]
- Updated dependencies [d7be864]
  - @shopify/shopify-api@15.0.1
  - @shopify/admin-api-client@2.0.1
  - @shopify/storefront-api-client@2.0.1
  - @shopify/shopify-app-session-storage@7.0.1

## 6.0.1

### Patch Changes

- e084f75: Restrict where `authenticate.admin` follows exit-iframe redirects. The destination may now only be the app's own origin (including relative paths) or the Shopify admin (`admin.shopify.com`, and `<shop>.myshopify.com` under `/admin`), over https with no custom port. Other destinations are refused. Apps that passed their own external URL to the exit-iframe endpoint should use `redirect(url, { target: '_top' })` instead.

## 6.0.0

### Major Changes

- d641a62: Remove `eventId` and `resourceId` from events webhooks

  Shopify is dropping the `shopify-event-id` and `shopify-resource-id` headers from events deliveries, so the libraries no longer read them. Both fields are gone from the public types, which makes this a breaking change.

  Webhooks are unaffected. They keep the `X-Shopify-Event-Id` header and the `eventId` field.

  ## Migration Guide

  Stop reading `eventId` and `resourceId` on events deliveries. Neither field has a direct equivalent: `eventId` identified the event behind a delivery, and `resourceId` carried the root resource's GID, which you can read from the payload instead.

  To deduplicate events deliveries, use `webhookId`. It comes from the `shopify-webhook-id` header, which Shopify still sends, and it is unique per delivery.

  ### For @shopify/shopify-app-remix and @shopify/shopify-app-react-router

  **Before:**

  ```typescript
  export const action = async ({request}: ActionFunctionArgs) => {
    const {webhookType, eventId, resourceId} =
      await authenticate.webhook(request);

    if (webhookType === 'events') {
      console.log(`Event ${eventId} for resource ${resourceId}`);
    }

    return new Response();
  };
  ```

  **After:**

  ```typescript
  export const action = async ({request}: ActionFunctionArgs) => {
    const {webhookType, payload} = await authenticate.webhook(request);

    if (webhookType === 'events') {
      // eventId and resourceId are no longer set on events deliveries.
      // The root resource's GID is in the payload.
      console.log(payload);
    }

    return new Response();
  };
  ```

### Patch Changes

- Updated dependencies [d641a62]
  - @shopify/shopify-api@15.0.0
  - @shopify/shopify-app-session-storage@7.0.0

## 5.0.1

### Patch Changes

- 53fdafb: Clarify billing reference docs: label the `billing` object as Manual Pricing, and note that Shopify App Pricing supports usage-based plans through the App Events API instead of usage records.
- 8689457: Redact OAuth credentials from HTTP debug logs. When debug-level logging is enabled, OAuth token request bodies are no longer written to the log, and credential headers (`Authorization`, `Cookie`, `Set-Cookie`, `X-Shopify-Access-Token`, `Shopify-Storefront-Private-Token`, `X-Shopify-Storefront-Access-Token`) are replaced with `****`. This comes from `@shopify/shopify-api` and applies to every API client this package creates.
- Updated dependencies [8689457]
  - @shopify/shopify-api@14.0.1
  - @shopify/shopify-app-session-storage@6.0.1

## 5.0.0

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

- 84397d9: Removed deprecated `subTopic` from webhooks. The subTopic feature was deprecated in API version 2024-04 and fully removed in 2024-07.

  ## Migration Guide

  The `subTopic` feature was deprecated in API version 2024-04 and fully removed in 2024-07. Use [webhook filters](https://shopify.dev/docs/apps/build/webhooks/customize/filters) instead.

  ### For @shopify/shopify-api

  **Webhook Handlers** - Remove the `subTopic` parameter:

  **Before:**

  ```typescript
  async function handler(
    topic: string,
    shop: string,
    body: string,
    webhookId: string,
    apiVersion: string,
    subTopic: string,
  ) {
    console.log(`SubTopic: ${subTopic}`);
    // handler logic
  }
  ```

  **After:**

  ```typescript
  async function handler(
    topic: string,
    shop: string,
    body: string,
    webhookId: string,
    apiVersion: string,
  ) {
    // subTopic is no longer available
    // Use filters when registering webhooks instead
    // handler logic
  }
  ```

  **Webhook Registration** - Replace `subTopic` with `filter`:

  **Before:**

  ```typescript
  shopify.webhooks.addHandlers({
    METAOBJECTS_CREATE: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: '/webhooks',
      subTopic: 'type:my-metaobject-type',
    },
  });
  ```

  **After:**

  ```typescript
  // For metaobjects webhooks, filters are now REQUIRED
  shopify.webhooks.addHandlers({
    METAOBJECTS_CREATE: {
      deliveryMethod: DeliveryMethod.Http,
      callbackUrl: '/webhooks',
    },
  });

  // Apply filters via the GraphQL Admin API or app configuration:
  // filter: "type:my-metaobject-type"
  // Multiple types: "type:banana OR type:apple"
  ```

  ### For @shopify/shopify-app-remix and @shopify/shopify-app-react-router

  Remove `subTopic` from webhook context:

  **Before:**

  ```typescript
  export const action = async ({request}: ActionFunctionArgs) => {
    const {topic, subTopic, payload} = await authenticate.webhook(request);
    console.log(`SubTopic: ${subTopic}`);
    return new Response();
  };
  ```

  **After:**

  ```typescript
  export const action = async ({request}: ActionFunctionArgs) => {
    const {topic, payload} = await authenticate.webhook(request);
    // Use the payload data to determine specifics
    // For metaobjects: payload.type contains the metaobject type
    return new Response();
  };
  ```

  ### Important Notes
  - **Metaobjects webhooks** (`metaobjects/create`, `metaobjects/update`, `metaobjects/delete`) now **require filters**
  - Use `filter: "type:{type}"` format where `{type}` is the metaobject definition's type
  - Wildcard filters like `type:*` are not supported - explicitly specify each type
  - For app-owned metaobject definitions, use the full type value: `app--{your-app-id}--{some-namespace}`

  Learn more: [Webhook filters documentation](https://shopify.dev/docs/apps/build/webhooks/customize/filters)

### Patch Changes

- c7ab037: Updated `isbot`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies
- f4aa24e: Fix 'Authenticating admin request' info log always showing null for shop. The shop is now logged after it is extracted from the session token context, so it reflects the actual shop value instead of null.
- 857c598: Harden app proxy authentication by rejecting repeated security parameters while preserving repeated application query parameters. App proxy HMAC validation now consumes structured URL search parameters in the shared API package.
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
  - @shopify/admin-api-client@2.0.0
  - @shopify/storefront-api-client@2.0.0
  - @shopify/shopify-app-session-storage@6.0.0

## 4.2.1

### Patch Changes

- a71dc5c: Add @publicDocs JSDoc tags to top-level types and upgrade @shopify/generate-docs to v1.1.0 to enable v2 documentation pipeline.
- e510582: Updated `@graphql-codegen/introspection`, ` @graphql-codegen/typescript`, ` isbot` dependencies
- 832fad0: Updated `isbot` dependencies
- 53cd998: Updated `@remix-run/server-runtime` dependencies
- e4db082: Add `webhookId` (`shopify-webhook-id`) as a required field on Events webhooks. This is the true idempotency key for webhook deliveries. Previously, only `eventId` was extracted for Events webhooks and was used as a fallback for `webhookId` in downstream packages. This is no longer true. Both fields now coexist and represent distinct values.
- 0bdc123: `AppProxyForm` and `AppProxyLink` now use `forwardRef`, allowing consumers to
  attach a ref to the underlying DOM element (e.g. `form.current.submit()`).
- 1a6c3bf: Fixed an issue where `authenticate.admin(request).redirect(...)` could propagate embedded request parameters (including the session token) to a cross-origin destination when given a protocol-relative or backslash-prefixed URL. The same-origin check now uses the resolved URL's origin rather than a lexical prefix match, so only genuine same-origin redirects inherit request parameters.
- Updated dependencies [9264a64]
- Updated dependencies [e510582]
- Updated dependencies [832fad0]
- Updated dependencies [6c95ae1]
- Updated dependencies [e4db082]
- Updated dependencies [7ec655a]
  - @shopify/shopify-api@13.1.0
  - @shopify/shopify-app-session-storage@5.0.1

## 4.2.0

### Minor Changes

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

- 1eb863d: Add support for verifying webhooks delivered with the new `shopify-*` headers (replacing the previous `x-shopify-*` headers), and refactor webhook validation types to a discriminated union on `webhookType`.

  **Breaking change in `@shopify/shopify-api`:** `WebhookFields` is now a discriminated union (`WebhooksWebhookFields | EventsWebhookFields`) keyed on the required `webhookType` field. `webhookId` only exists on `WebhooksWebhookFields`; `eventId` is required on `EventsWebhookFields`. Consumers must narrow on `webhookType` to access type-specific fields. Both `WebhooksWebhookFields` and `EventsWebhookFields` are exported for use in type narrowing.

  Before:

  ```typescript
  const check = await shopify.webhooks.validate({rawBody, rawRequest: request});
  if (check.valid) {
    console.log(check.webhookId);
  }
  ```

  After:

  ```typescript
  const check = await shopify.webhooks.validate({rawBody, rawRequest: request});
  if (check.valid) {
    if (check.webhookType === 'webhooks') {
      console.log(check.webhookId); // only on webhooks
      console.log(check.subTopic); // only on webhooks
    } else {
      console.log(check.eventId); // only on events
      console.log(check.handle); // only on events
      console.log(check.action); // only on events
      console.log(check.resourceId); // only on events
    }
  }
  ```

  **`@shopify/shopify-app-react-router` and `@shopify/shopify-app-remix`:** The webhook context now includes new fields based on the new webhook headers, such as `webhookType`, `handle`, `action`, `resourceId`, `triggeredAt`, and `eventId`. For events webhooks, `webhookId` is set to the value of the `eventId` header for backwards compatibility — prefer using `eventId` directly for events webhooks, as `webhookId` will be removed from events webhooks in the next major version.

  ```typescript
  export const action = async ({request}: ActionFunctionArgs) => {
    const {webhookType, handle, action, resourceId, triggeredAt, eventId} =
      await authenticate.webhook(request);
    return new Response();
  };
  ```

### Patch Changes

- 97d3b06: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- 4c1789b: Updated `@graphql-codegen/typescript`, ` @parcel/watcher`, ` isbot` dependencies
- d5ae946: Publish TypeScript source files to npm so "Go to Definition" in IDEs navigates to real source code instead of compiled `.d.ts` declaration files. Source maps already pointed to the correct paths — the source files just weren't included in the published packages.
- Updated dependencies [0d4a3f7]
- Updated dependencies [4c1789b]
- Updated dependencies [78c8968]
- Updated dependencies [d5ae946]
- Updated dependencies [0bb7837]
- Updated dependencies [1eb863d]
  - @shopify/shopify-api@13.0.0
  - @shopify/admin-api-client@1.1.2
  - @shopify/storefront-api-client@1.0.10
  - @shopify/shopify-app-session-storage@5.0.0

## 4.1.1

### Patch Changes

- f731b82: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- 60dc5ce: Updated `isbot` dependencies
- b714d46: Updated `@remix-run/server-runtime` dependencies
- Updated dependencies [60dc5ce]
- Updated dependencies [0fa5ef7]
  - @shopify/shopify-api@12.3.0
  - @shopify/shopify-app-session-storage@4.0.5

## 4.1.0

### Minor Changes

- f4beba1: We are introducing support for expiring offline access tokens. This feature improves security by limiting the lifespan of offline access tokens and automatically refreshing them using refresh tokens.
  - **New Future Flag**: Added `expiringOfflineAccessTokens` (boolean) to the `future` configuration in `shopifyApp`. When enabled, the library will start using expiring offline tokens and automatically check if it is expired or nearing expiration. If expired/expiring, it attempts to refresh the access token using the stored refresh token. Defaults to `false` for backward compatibility.
  - **Automatic Token Refresh**: Integrated token refresh logic into authentication flows (`flow`, `fulfillmentService`, `appProxy`, `webhooks`) and unauthenticated contexts (`admin`, `storefront`). When a session is loaded and found to be expired (or expiring within 5 minutes), and the feature is enabled, the library transparently refreshes the token and persists the new session data. This behavior applies to both offline and online tokens.

  To enable expiring offline access tokens in your app, you must ensure your session storage can persist refresh tokens. For now, this will only work if you are using the Prisma Session Storage package. We're starting with Prisma since this is what the majority of our developers use. If you're using a different session storage adapter and would like support for expiring offline tokens, we'd love to hear from you! If you are using Prisma, follow these steps:
  1. Update your `@shopify/shopify-api` and `@shopify/shopify-app-session-storage-prisma` packages to the latest version.
  2. Update your Prisma schema to include the `refreshToken` and `refreshTokenExpires` fields in the `Session` model:

  ```prisma
  model Session {
    // ...
    refreshToken        String?
    refreshTokenExpires DateTime?
  }
  ```

  3. Run a migration to update your database:

  ```sh
  npx prisma migrate dev
  ```

  4. Update the generated types to include the new fields:

  ```sh
  npx prisma generate
  ```

  5. Enable the future flag in your app configuration:

  ```ts
  const shopify = shopifyApp({
    // ... other config
    future: {
      expiringOfflineAccessTokens: true,
    },
  });
  ```

  When enabled, calls to `shopify.authenticate.admin`, `shopify.authenticate.flow`, etc., will automatically handle token refreshing for offline sessions.

### Patch Changes

- Updated dependencies [a6a13bf]
- Updated dependencies [f1af47e]
  - @shopify/shopify-api@12.2.0
  - @shopify/shopify-app-session-storage@4.0.4

## 4.0.6

### Patch Changes

- Updated dependencies [98f1be9]
  - @shopify/shopify-api@12.1.2
  - @shopify/shopify-app-session-storage@4.0.3

## 4.0.5

### Patch Changes

- Updated dependencies [b3716f8]
  - @shopify/shopify-api@12.1.1
  - @shopify/shopify-app-session-storage@4.0.2

## 4.0.4

### Patch Changes

- Updated dependencies [a6c4fed]
  - @shopify/shopify-api@12.1.0
  - @shopify/shopify-app-session-storage@4.0.1

## 4.0.3

### Patch Changes

- e9e5736: Test Release

## 4.0.2

### Patch Changes

- aad39bd: Make it clear that you should use `@shopify/shopify-app-react-router`

  Only use `@shopify/shopify-app-remix` if you have an existing Remix app and have not yet upgraded.

  If you are building a new Shopify app you should use React Router and not Remix. Please see the [Quick start guide for React Router](https://github.com/Shopify/shopify-app-template-react-router?tab=readme-ov-file#quick-start).

  If you already have a Remix app, you should upgrade to React Router. Please see the [Upgrading to React Router guide](https://github.com/Shopify/shopify-app-template-react-router/wiki/Upgrading-from-Remix).

## 4.0.1

### Patch Changes

- 7488abc: [AppProvider] - automatically handle the "shopify:navigate" event for Remix apps using Polaris Web Components. If using Polars React, this has no effect.

## 4.0.0

### Major Changes

- dc41d09: Require Node >= v20.10.0. Remove crypto dependency in favor of globalThis.crypto

  If you are using Node, make sure you are using Node version 20 or above

  If you are using `setCrypto` from `'@shopify/shopify-api'` you can remove this code.

- d7bd799: Remove REST entirely.

  9 months ago in version 3.5.0 we signalled our intent to remove REST ([Shopify is all-in on GraphQL](https://www.shopify.com/ca/partners/blog/all-in-on-graphql)). At that time we added the `removeRest` flag to allow the small percentage of Remix apps that use REST to gradually migrate to GraphQL in preparation for this version.

  The time has now come to remove REST entirely from the Remix package. As such, you will need to migrate any remaining REST queries to GraphQL.

  If you previously adopted the `removeRest` flag, you'll need to remove that flag.

  BEFORE:

  ```ts
  import {shopifyApp} from '@shopify/shopify-app-remix/server';

  const shopify = shopifyApp({
    future: {
      unstable_newEmbeddedAuthStrategy: true,
      removeRest: true,
    },
    // ...etc
  });
  ```

  AFTER:

  ```ts
  import {shopifyApp} from '@shopify/shopify-app-remix/server';

  const shopify = shopifyApp({
    future: {
      unstable_newEmbeddedAuthStrategy: true,
    },
    // ...etc
  });
  ```

  If you have any REST queries in your app, you'll need to migrate those to GraphQL.

  BEFORE:

  ```ts
  import {json} from '@remix-run/node';
  import {authenticate} from '../shopify.server';

  export const loader = async ({request}) => {
    const {admin} = await authenticate.admin(request);

    const response = await admin.rest.get({
      path: '/customers/count.json',
    });
    const customers = await response.json();

    return json({customers});
  };
  ```

  AFTER:

  ```ts
  import {json} from '@remix-run/node';
  import {authenticate} from '../shopify.server';

  export const loader = async ({request}) => {
    const {admin} = await authenticate.admin(request);

    const response = await admin.graphql(QUERY);
    const customers = await response.json();

    return json({customers});
  };
  ```

  Please see the [REST to GraphQL Migration guide](https://shopify.dev/docs/apps/build/graphql/migrate) for more detailed REST to GraphQL examples.

- 762224d: The `LATEST_API_VERSION` and `RELEASE_CANDIDATE_API_VERSION` constants have been removed from the package. The `apiVersion` parameter is now **required** in the `shopifyApp` configuration.

  We are making this change to ensure the API versions do not change without the developer explicitly opting into the new version. This removes the potential for apps to break unexpectedly and should reduce overall maintenance.

  ### Migration Steps

  #### Step 1: Update Your Imports

  **Before:**

  ```typescript
  import {
    LATEST_API_VERSION,
    shopifyApp,
  } from '@shopify/shopify-app-remix/server';
  // or
  import {
    RELEASE_CANDIDATE_API_VERSION,
    shopifyApp,
  } from '@shopify/shopify-app-remix/server';
  ```

  **After:**

  ```typescript
  import {ApiVersion, shopifyApp} from '@shopify/shopify-app-remix/server';
  ```

  #### Step 2: Update Your Configuration

  **Before:**

  ```typescript
  const shopify = shopifyApp({
    apiKey: process.env.SHOPIFY_API_KEY!,
    apiSecretKey: process.env.SHOPIFY_API_SECRET!,
    scopes: process.env.SCOPES?.split(',')!,
    appUrl: process.env.SHOPIFY_APP_URL!,
    apiVersion: LATEST_API_VERSION, // or omitted entirely
  });
  ```

  **After:**

  ```typescript
  const shopify = shopifyApp({
    apiKey: process.env.SHOPIFY_API_KEY!,
    apiSecretKey: process.env.SHOPIFY_API_SECRET!,
    scopes: process.env.SCOPES?.split(',')!,
    appUrl: process.env.SHOPIFY_APP_URL!,
    apiVersion: ApiVersion.July25, // Now required - choose your desired version
  });
  ```

### Patch Changes

- 79b2fbe: Swap semver package for compare-versions package. Compare versions is a lighter weight and suits the packages needs just fine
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

## 3.8.5

### Patch Changes

- Updated dependencies [818450f]
  - @shopify/shopify-api@11.14.1
  - @shopify/shopify-app-session-storage@3.0.20

## 3.8.4

### Patch Changes

- 447348f: Resolve bug with signal option on requests
- 953badc: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- e298a0c: Fix issue with missing sourcemaps
- 0b51ba6: Tweak docs for scopes object
- Updated dependencies [447348f]
- Updated dependencies [3d9457f]
- Updated dependencies [e298a0c]
- Updated dependencies [25bf95f]
  - @shopify/shopify-api@11.14.0
  - @shopify/admin-api-client@1.1.1
  - @shopify/storefront-api-client@1.0.9
  - @shopify/shopify-app-session-storage@3.0.19

## 3.8.3

### Patch Changes

- ea6927b: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- 5926c00: Updated `isbot` dependencies
- 4845cda: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- cbe1c10: Updated `isbot` dependencies
- Updated dependencies [6aed7c0]
- Updated dependencies [5926c00]
- Updated dependencies [cbe1c10]
- Updated dependencies [b05d09b]
- Updated dependencies [f8da2d3]
  - @shopify/shopify-api@11.13.0
  - @shopify/admin-api-client@1.1.0
  - @shopify/shopify-app-session-storage@3.0.18
  - @shopify/storefront-api-client@1.0.8

## 3.8.2

### Patch Changes

- 981c948: Update directory path
- Updated dependencies [7a076ac]
- Updated dependencies [ecacdf3]
- Updated dependencies [981c948]
  - @shopify/shopify-api@11.12.0
  - @shopify/shopify-app-session-storage@3.0.17
  - @shopify/storefront-api-client@1.0.7
  - @shopify/admin-api-client@1.0.8

## 3.8.1

### Patch Changes

- Updated dependencies [4adbc2b]
  - @shopify/admin-api-client@1.0.7
  - @shopify/storefront-api-client@1.0.6
  - @shopify/shopify-api@11.11.1
  - @shopify/shopify-app-session-storage@3.0.16

## 3.8.0

### Minor Changes

- ea406d3: # Add release candidate API version
  Adds a constant that points to the [release candidate API version](https://shopify.dev/docs/api/usage/versioning#release-candidates).

  ```
  import { RELEASE_CANDIDATE_API_VERSION } from "@shopify/shopify-api";
  ```

### Patch Changes

- Updated dependencies [ea406d3]
  - @shopify/shopify-api@11.11.0
  - @shopify/shopify-app-session-storage@3.0.15

## 3.7.3

### Patch Changes

- e3d94f2: # Don't retry extension requests with invalid session tokens

  Requests from the embedded app admin UI are not retried when the session token is invalid. This is done with the special app bridge header `x-shopify-session-token-retry-request`.

  Requests from extensions cannot be retried, so we are no longer adding this header to the response.

- 9c1dac6: Updated `semver` dependencies
- 4f03d6e: Updated `@remix-run/server-runtime`, ` @remix-run/node`, ` @remix-run/react`, ` @remix-run/testing` dependencies
- 7bb22bc: fix Shopify internal local app development
- Updated dependencies [7bb22bc]
- Updated dependencies [85b4fb8]
  - @shopify/shopify-api@11.10.0
  - @shopify/shopify-app-session-storage@3.0.14

## 3.7.2

### Patch Changes

- b83364c: Updated `semver` dependencies
- Updated dependencies [7aaa0a8]
- Updated dependencies [86a1df6]
  - @shopify/shopify-api@11.9.0
  - @shopify/shopify-app-session-storage@3.0.13
  - @shopify/admin-api-client@1.0.6
  - @shopify/storefront-api-client@1.0.5

## 3.7.1

### Patch Changes

- Updated dependencies [7ff4467]
  - @shopify/shopify-api@11.8.1
  - @shopify/shopify-app-session-storage@3.0.12

## 3.7.0

### Minor Changes

- 89d803e: # Adds signal as request option

  This adds the `signal` option to the `request` method of the GraphQL client, for the shopify-api and shopify-app-remix packages to pass in an [AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) to abort requests, and set a timeout.

  If a request is aborted, an `HttpRequestError` will be thrown.

  This will allow you to set your own custom timeout, and abort requests.

  ```ts
  // Abort the request after 3 seconds
  await admin.graphql('{ shop { name } }', {
    signal: AbortSignal.timeout(3000),
  });
  ```

  ```ts
  // Abort the request after 3 seconds, and retry the request up to 2 times
  await admin.graphql('{ shop { name } }', {
    signal: AbortSignal.timeout(3000),
    tries: 2,
  });
  ```

- 724f3d9: # Function to authenticate POS UI extension requests

  A new API had been added to the `authenticate` module to authenticate POS UI extension requests.

  The `authenticate.public.pos` function is now available to authenticate POS UI extension requests.

  It returns the session token that was sent with the request and a `cors` function to ensure your app can respond to POS UI extension requests.

  ```ts
  //app/routes/pos.jsx
  import { authenticate } from "../shopify.server";
  export const action = async ({ request }) => {

          const {sessionToken } = await authenticate.public.pos(request);
          console.log(sessionToken, "sessionToken");

      return "hello world"
  }

  // extensions/pos-ui/src/Modal.jsx
  import React, { useEffect, useState } from 'react'

  import { Text, Screen, ScrollView, Navigator, reactExtension, useApi } from '@shopify/ui-extensions-react/point-of-sale'

  const Modal = () => {
    const api = useApi()
    const {getSessionToken} = api.session;
    const [token, setToken] = useState('');
    const [result, setResult] = useState('');

    useEffect(() => {
      const fetchToken = async () => {
        const newToken = await getSessionToken();
        setToken(newToken);
        await fetchWithToken(newToken);
      };

      async function fetchWithToken(token) {
        const result = await fetch(
          'https://decor-plasma-showtimes-beverages.trycloudflare.com/pos',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({}) // Add your POST data here
          },
        );
        const resultJson = await result.json();
        setResult(resultJson);
      }

     fetchToken();
    }, []); // Empty dependency array means this runs once on mount

    return (
      <Navigator>
        <Screen name="HelloWorld" title="Hello World!">
          <ScrollView>
            <Text>Welcome to the extension</Text>
            <Text> The result is: {JSON.stringify(result)}</Text>
          </ScrollView>
        </Screen>
      </Navigator>
    )
  }

  export default reactExtension('pos.home.modal.render', () => <Modal />);
  ```

### Patch Changes

- 32b86a3: Updated `@remix-run/server-runtime` dependencies
- 54eb408: Updated `isbot` dependencies
- a573a6c: Updated `isbot` dependencies
- Updated dependencies [54eb408]
- Updated dependencies [a573a6c]
- Updated dependencies [409597b]
- Updated dependencies [89d803e]
  - @shopify/shopify-api@11.8.0
  - @shopify/shopify-app-session-storage@3.0.11
  - @shopify/admin-api-client@1.0.5
  - @shopify/storefront-api-client@1.0.4

## 3.6.0

### Minor Changes

- 34fc75d: Add Shop context to logging

### Patch Changes

- 6681802: Updated `isbot` dependencies
- Updated dependencies [6b71f39]
- Updated dependencies [6681802]
- Updated dependencies [dc6b8ad]
  - @shopify/shopify-api@11.7.0
  - @shopify/shopify-app-session-storage@3.0.10

## 3.5.1

### Patch Changes

- 62b533e: Revert shop logging

## 3.5.0

### Minor Changes

- 7147103: Add Scopes API documentation for Remix
- 4bba5d4: Added `removeRest` future flag.

  When `removeRest` is `true`, the REST API will no longer be available. Please use the GraphQL API instead. See [Shopify is all-in on graphql](https://www.shopify.com/ca/partners/blog/all-in-on-graphql) for more information.

  If your app doesn't use the REST API, you can safely set `removeRest` to `true` and be ready for a future major release. If your app does use the REST API, you should migrate to the GraphQL API and then set `removeRest` to `true`.

- 301882d: Update logging to include Shop information
- dc75db6: Remove `wip_optionalScopesApi` future flag and enable [the Remix Scopes API](https://shopify.dev/docs/api/shopify-app-remix/v3/apis/scopes) by default.

  Example of checking for a granted scope on a shop with `scopes.query()`:

  ```ts
  export const loader = async ({ request }: LoaderFunctionArgs) => {
    const { scopes } = await authenticate.admin(request);

    const scopesDetail =  await scopes.query();

    return json({
      hasWriteProducts: scopesDetail.granted.includes('write_products'),
    });
  };

  export default function Index() {
    const {hasWriteProducts} = useLoaderData<typeof loader>();

    ...
  }
  ```

  See the [Remix Scopes API documentation](https://shopify.dev/docs/api/shopify-app-remix/v3/apis/scopes) for more details on this API, and the [Manage Access Scopes page](https://shopify.dev/docs/apps/build/authentication-authorization/app-installation/manage-access-scopes) on shopify.dev for more context how the Scopes APIs can be used to manage access scopes from one shop to another.

### Patch Changes

- Updated dependencies [6910d3d]
  - @shopify/shopify-api@11.6.1
  - @shopify/shopify-app-session-storage@3.0.9

## 3.4.0

### Minor Changes

- 9b217e5: Adds API to update the capped amount for a usage billing plan.

  A new billing helper function has been added to update the capped amount for a usage billing plan. This function redirects to a confirmation page where the merchant can confirm the update.

  ```ts
  await billing.updateUsageCappedAmount({
    subscriptionLineItemId:
      'gid://shopify/AppSubscriptionLineItem/12345?v=1&index=1',
    cappedAmount: {
      amount: 10,
      currencyCode: 'USD',
    },
  });
  ```

  Learn more about [App Billing](https://shopify.dev/docs/apps/launch/billing/subscription-billing).

### Patch Changes

- 59896e3: Updated `isbot` dependencies
- 5c01460: Adding toggle parameter flag to return implied scopes from Remix API Query by returning original scopes from AuthScopes instantiation

  Example:
  const scopes = new AuthScopes(['read_customers', 'write_customers', 'read_products', 'write_channels']);
  scopes.toArray() returns ['write_customers', 'read_products', 'write_channels']
  scopes.toArray(true) returns ['read_customers', 'write_customers', 'read_products', 'write_channels']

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
  - @shopify/admin-api-client@1.0.4
  - @shopify/storefront-api-client@1.0.3

## 3.3.2

### Patch Changes

- 50f8ab0: Updated `@remix-run/server-runtime` dependencies
- Updated dependencies [18ee7e2]
- Updated dependencies [97c31fb]
- Updated dependencies [6bda2fc]
- Updated dependencies [7a2e78a]
  - @shopify/shopify-api@11.5.0
  - @shopify/admin-api-client@1.0.3
  - @shopify/shopify-app-session-storage@3.0.7

## 3.3.1

### Patch Changes

- 2ecb1ac: Add more docs on when to use app-specific vs shop-specific webhooks and which methods/config uses which approach
- Updated dependencies [323bef3]
- Updated dependencies [fb48795]
  - @shopify/shopify-api@11.4.1
  - @shopify/shopify-app-session-storage@3.0.6

## 3.3.0

### Minor Changes

- 4a1ffad: Adds API to create usage records for billing

  A new billing helper function has been added to create usage records for a usage billing plan.

  ```ts
  const chargeBilling = await billing.createUsageRecord({
    description: 'Usage record for product creation',
    price: {
      amount: 1,
      currencyCode: 'USD',
    },
    isTest: true,
  });
  console.log(chargeBilling);
  ```

  Learn more about [App Billing](https://shopify.dev/docs/apps/launch/billing/subscription-billing).

### Patch Changes

- a426889: Exposing override types for `lineItems` in the billing `request` method.
- 8e61a39: setUpValidRequest in shopify-api now preserves headers. Documentation for test helpers now more accurately describes use cases.
- 2266e7f: Return revoked scopes instead of querying for scopes after revoking
- Updated dependencies [4e143ec]
- Updated dependencies [4a1ffad]
- Updated dependencies [a426889]
- Updated dependencies [8e61a39]
  - @shopify/shopify-api@11.4.0
  - @shopify/shopify-app-session-storage@3.0.5
  - @shopify/admin-api-client@1.0.2
  - @shopify/storefront-api-client@1.0.2

## 3.2.0

### Minor Changes

- 8f92455: Test helpers and changes to enable automated unit and e2e testing for @shopify/shopify-app-remix

  See [documentation](../shopify-api/docs/guides/test-helpers.md) for examples on how to use these helper methods.

  ```ts
  import prisma from '~/db.server';
  import { PrismaSessionStorage } from '@shopify/shopify-app-session-storage-prisma';
  import {
    RequestType,
    setUpValidRequest,
    setUpValidSession,
  } from '@shopify/shopify-api/test-helpers';

  // set up test Session
  const sessionStorage = new PrismaSessionStorage(prisma);
  const session = await setUpValidSession({
    shop: getShopValue('test-shop');
  });
  await sessionStorage.storeSession(session);

  let request: Request = ... // the request intercepted by end-to-end testing framework

  const authorizedRequest = setUpValidRequest(
    {
      type: RequestType.Extension,
      store: `test-shop-${process.env.TEST_PARALLEL_INDEX}`,
      apiKey: ..., // the same value as `apiKey` passed to shopifyApi()
      apiSecretKey: ..., // the same value as `apiSecretKey` passed to shopifyApi()
    },
    request
  );

  // use authorizedRequest to complete the request, or use the url or headers of authorizedRequest to modify the original request.

  ... // complete testing here

  // tear down test Session
  await sessionStorage.deleteSession(session.id);
  ```

### Patch Changes

- e944c72: Updated `isbot` dependencies
- 446ef79: Updates the interface of the Scopes API
- edb1515: Fixed an issue with relative URLs in the admin context `redirect` helper, which caused it to fail on Safari.
- 2d5675f: Improved the error message when an empty appUrl configuration is received to remind the developer to set the environment variables.
- Updated dependencies [cf8cc7c]
- Updated dependencies [e944c72]
- Updated dependencies [e9b4f22]
- Updated dependencies [8f92455]
  - @shopify/shopify-api@11.3.0
  - @shopify/shopify-app-session-storage@3.0.4

## 3.1.0

### Minor Changes

- a84dadb: # Add support for merchant custom apps

  Merchant custom apps or apps that are distributed by the Shopify Admin are now supported.

  These apps do not Authorize by OAuth, and instead use a access token that has been generated by the Shopify Admin.

  Apps of this type are standalone apps and are not initiated from the Shopify Admin. Therefore it is **up to the developer of the app to add login and authentication functionality**.

  To use this library with Merchant Custom Apps set the following configuration in the `shopify.server` file:

  ```ts
  const shopify = shopifyApp({
    apiKey: "your-api-key",
    apiSecretKey: "your-api-secret-key",
    adminApiAccessToken:"shpat_1234567890",
    distribution: AppDistribution.ShopifyAdmin,
    appUrl: "https://localhost:3000",
    isEmbeddedApp: false,
  ```

  Session storage is _not_ required for merchant custom apps. A session is created from the provided access token.

  At this time merchant custom apps are not supported by the Shopify CLI. Developers will need to start the development server directly.

  ```sh
  npm exec remix vite:dev
  ```

  You can then access the the app at `http://localhost:3000/app?shop=my-shop.myshopify.com`

- 9cba2d3: Allow responses from afterAuth to bubble up to the Remix loader
- 071ec13: Make session storage optional for merchant custom apps

  Providing a session storage to the `shopifyApp()` function is now optional for apps with a distribution of `AppDistribution.ShopifyAdmin`. Apps with this distribution create the session from the configured access tokens.

- d022f8c: Change `billing.check` and `billing.subscription` to work without a billing config, so apps can use [Shopify managed pricing](https://shopify.dev/docs/apps/launch/billing/managed-pricing).
- e69f4a8: # Add Admin path parsing to redirect

  You can now pass in an admin path to the redirect function to redirect to a page in the Shopify Admin. This uses the same syntax App Bridge uses to [redirect](https://shopify.dev/docs/api/app-bridge-library/apis/navigation#example-navigating-to-pages-in-the-shopify-admin) to the Shopify Admin.

  ```ts
  export const action = async ({request}: ActionFunctionArgs) => {
    const {redirect} = await authenticate.admin(request);

    return redirect(`shopify://admin/products/123456`, {target: '_top'});
  };
  ```

- 1aa226b: Return headers in responses from GraphQL client.

  Headers are now returned in the response object from the GraphQL client.

  In apps using the `@shopify/shopify-app-remix` package the headers can be access as follows:

  ```ts
    const response = await admin.graphql(
      ...

    const responseJson = await response.json();
    const responseHeaders = responseJson.headers
    const xRequestID = responseHeaders? responseHeaders["X-Request-Id"] : '';
    console.log(responseHeaders);
    console.log(xRequestID, 'x-request-id');
  ```

### Patch Changes

- 207b9d8: Throw a 500 response instead of a redirect if we detect a redirect loop in /auth/login.
- badbdde: Allow \_blank targets in the redirect helper `target` option.
- Updated dependencies [05fb23d]
- Updated dependencies [192cc6b]
- Updated dependencies [06793fb]
- Updated dependencies [3a0a3d4]
- Updated dependencies [1aa226b]
- Updated dependencies [3cf3c56]
  - @shopify/shopify-api@11.2.0
  - @shopify/shopify-app-session-storage@3.0.3
  - @shopify/admin-api-client@1.0.1
  - @shopify/storefront-api-client@1.0.1

## 3.0.2

### Patch Changes

- 1de1f15: bump jose from 5.4.0 to 5.4.1
- Updated dependencies [1de1f15]
- Updated dependencies [ea7c05d]
  - @shopify/shopify-api@11.1.0
  - @shopify/shopify-app-session-storage@3.0.2

## 3.0.1

### Patch Changes

- 8eafd2b: Fixed creation of nested REST resource objects in the Remix package.
- 07ed16a: Loosen type check on topics to allow declarative webhooks
- Updated dependencies [58fb360]
- Updated dependencies [8eafd2b]
  - @shopify/shopify-api@11.0.1
  - @shopify/shopify-app-session-storage@3.0.1

## 3.0.0

### Major Changes

- 9ae62fc: Remove v3_authenticate_public future flag and enable functionality be default.

  See more details in the [migration guide](./docs/MIGRATION_V3.md).

- 7179ef9: Remove v3_lineItemBilling future flag and enable functionality be default.

  See more details in the [migration guide](./docs/MIGRATION_V3.md).

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.
- b1e6ff0: Remove v3_webhookAdminContext future flag and enable functionality.

  See more details in the [migration guide](./docs/MIGRATION_V3.md).

- f346f03: Apps can no longer import server-side functions using the following statements:

  ```diff
  import '@shopify/shopify-app-remix/adapters/node';
  + import {shopifyApp} from '@shopify/shopify-app-remix';
  ```

  With the addition of React component to this package, we've separated the exports between server and react code, as in:

  ```diff
  import '@shopify/shopify-app-remix/server/adapters/node';
  + import {shopifyApp} from '@shopify/shopify-app-remix/server';
  - import {shopifyApp} from '@shopify/shopify-app-remix';
  import {AppProvider} from '@shopify/shopify-app-remix/react';
  ```

  See more details in the [migration guide](./docs/MIGRATION_V3.md).

### Minor Changes

- a810211: Add API to Authenticate requests from customer account extensions
- 36e3c62: Add support for Node 22.
- 8475ae7: Made it possible to create types for the context objects returned by the various `authenticate` methods from the actual `shopifyApp` object. With this, apps can pass the contexts and their components as function arguments much more easily.

### Patch Changes

- 5c72853: Added debugging for request information when we fail to find a session during app proxy authentication.
- a42efff: Bump isbot from 5.1.4 to 5.1.6
- e305364: Invalidating accessToken instead of deleting the record when handling 401 errors
- 94bb896: Bump semver from 7.6.0 to 7.6.2
- Updated dependencies [d9f2601]
- Updated dependencies [92b6772]
- Updated dependencies [b5a4735]
- Updated dependencies [a42efff]
- Updated dependencies [9749f45]
- Updated dependencies [36e3c62]
- Updated dependencies [6970109]
  - @shopify/shopify-api@11.0.0
  - @shopify/admin-api-client@1.0.0
  - @shopify/storefront-api-client@1.0.0
  - @shopify/shopify-app-session-storage@3.0.0

## 2.8.2

### Patch Changes

- 65325b8: Change v10_lineItemBilling flag to lineItemBilling
- fa94e85: Fix an issue that rejected requests from Shopify POS / Mobile due to their User-Agents being labeled as bots.
- 637c6c3: This `scopes` field on the API config object is now optional. If your app is using the new [managed install flow](https://shopify.dev/docs/apps/auth/installation), it is now recommended you omit the `scopes` property from the config object.
- 1b5d80e: Removed `@remix-run/node` as a direct dependency. Any app using the Vercel adapter already needs `@remix-run/node`, so this shouldn't affect any apps.
- Updated dependencies [379206c]
- Updated dependencies [715a120]
- Updated dependencies [65325b8]
- Updated dependencies [637c6c3]
- Updated dependencies [a8d4b3e]
- Updated dependencies [6f1a98e]
- Updated dependencies [61576be]
- Updated dependencies [379206c]
  - @shopify/shopify-api@10.0.0
  - @shopify/storefront-api-client@0.3.4
  - @shopify/shopify-app-session-storage@2.1.5
  - @shopify/admin-api-client@0.2.9

## 2.8.1

### Patch Changes

- 8c97e8a: Updated dependency on isbot
- Updated dependencies [16f52ee]
- Updated dependencies [8c97e8a]
  - @shopify/shopify-api@9.7.2
  - @shopify/shopify-app-session-storage@2.1.4

## 2.8.0

### Minor Changes

- cb656dc: Added `AppProxy` React components to enable JS behind proxies

### Patch Changes

- 9a41180: Fixed an issue where full page reloads broke HMR on pages loaded for more than a minute
- 4aa4b59: Bump shopify-api to v9.6.0
- 883fe7b: Bumps @shopify/shopify-api to v9.6.2
- 753d406: Update @shopify/shopify-api to v9.7.1
- Updated dependencies [4aa4b59]
- Updated dependencies [883fe7b]
- Updated dependencies [753d406]
  - @shopify/shopify-app-session-storage@2.1.3

## 2.7.0

### Minor Changes

- 6e45991: Adds an API to authenticate fulfillment service notifications

  Learn more about [fulfillment service apps](https://shopify.dev/docs/apps/fulfillment/fulfillment-service-apps/manage-fulfillments).

  ```
  //app/routes/fulfillment_order_notification.jsx

  import { authenticate } from "../shopify.server";

  export const action = async ({ request }) => {
      const { admin, payload } = await authenticate.fulfillmentService(request);

      if (!admin) {
        throw new Response();
      }
      console.log(payload.kind, 'kind'); //FULFILLMENT_REQUEST
      throw new Response();
    };
  ```

### Patch Changes

- 674f6e3: Show an INFO log for disabled future flags to encourage apps to migrate ahead of time, making major version bumps simpler.
- 3938adc: Update shopify-api-js to v9.5
- c6c975f: Update @shopify/shopify-api to 9.5.1
- 5aecf7d: Make `authenticate.webhook` return type's `payload` field more flexible, so apps aren't required to cast every value.
- Updated dependencies [3938adc]
- Updated dependencies [c6c975f]
  - @shopify/shopify-app-session-storage@2.1.2

## 2.6.1

### Patch Changes

- c95cfdf: Update AppConfig type to Readonly. The config should not be modified after it is created.
- 6deb1bd: Updated dependency on `semver`

## 2.6.0

### Minor Changes

- 1002934: Add new v3_lineItemBilling future flag

  With this future flag you can configure billing plans to have multiple line items, eg. a recurring plan and a usage based plan.

  ```ts
  //shopify.server.ts
  import { shopifyApp, BillingInterval } from "@shopify/shopify-app-remix/server";

  export const MONTHLY_PLAN = 'Monthly subscription';
  export const ANNUAL_PLAN = 'Annual subscription';

  const shopify = shopifyApp({
    // ...etc
    billing: {
      [MONTHLY_PLAN]: {
        lineItems: [
         {
           amount: 5,
           currencyCode: 'USD',
           interval: BillingInterval.Every30Days,
          }
          {
              amount: 1,
              currencyCode: 'USD',
              interval: BillingInterval.Usage
              terms: "1 dollar per 1000 emails",
          }
        ],
      },
    },
    future: {v3_lineItemBilling: true}
  });
  export default shopify;
  export const authenticate = shopify.authenticate;

  ```

- 956f493: Allow subscribing to webhooks with sub-topics
- 6df84d2: Introduce Vercel adapter to fix deploys to Vercel.

  Since v.9.0.0 of `@shopify/shopify-api` developers deploying their Remix apps to Vercel have encountered errors.

  Developers looking to deploy their application to Vercel should replace references to import `"@shopify/shopify-app-remix/adapters/node";` with `"@shopify/shopify-app-remix/adapters/vercel";` to properly load the required global variables.

### Patch Changes

- 02a8341: Updated dependency on `@shopify/shopify-api` to 9.3.1
- 321d6a4: Update @shopify/shopify-api to 9.3.2
- 7787a1a: Fix billing redirect issue when using the new embedded auth strategy
- Updated dependencies [02a8341]
- Updated dependencies [321d6a4]
  - @shopify/shopify-app-session-storage@2.1.1

## 2.5.1

### Patch Changes

- 22b7744: Throw error when attempting to exit-iframe with an invalid URL

## 2.5.0

### Minor Changes

- 6d5b4e0: Add check function to the billing API
- ba3eff7: Added a new method `shopify.authenticate.flow(request)`, which will validate a Flow extension request, and return the payload / API clients to the app.
- da09f4e: Add SessionNotFoundError for unauthenticated requests
- 64e0246: Update shopify-api version to 9.2.0

### Patch Changes

- 8811faa: Updated the `@shopify/admin-api-client` dependency
- f5742c1: Updated dependency on `@shopify/shopify-api`
- d0a5483: Remove references to unstable_tokenExchange
- 37dff44: Updated Remix dependencies to v2.5.1
- Updated dependencies [f5742c1]
- Updated dependencies [64e0246]
  - @shopify/shopify-app-session-storage@2.1.0

## 2.4.0

### Minor Changes

- 2473c85: Add new embedded authorization strategy relying on Shopify managed install and OAuth token exchange

  :exclamation: For more information on how to enable this feature, see ["New Embedded Authorization Strategy"](./README.md#new-embedded-authorization-strategy)

### Patch Changes

- 35b74dd: Fixes a bug that was causing external redirects to fail in remix actions
- 42013e8: Minor refactor in login.ts to use new URL util method from shopify-api-js
- b4eeb24: Improved and simplified package.json dependencies
- b998c30: Bump shopify-api version from 9.0.1 to 9.0.2
- b998c30: Handle webhook registration throttling error
- f445164: Use 'body' field from GraphqlQueryError when logging session validation error
- Updated dependencies [b4eeb24]
- Updated dependencies [b998c30]
  - @shopify/shopify-app-session-storage@2.0.4

## 2.3.0

### Minor Changes

- a9c7836: Adding support for the new clients from `@shopify/admin-api-client` and `@shopify/storefront-api-client` that can leverage `@shopify/api-codegen-preset` to automatically type GraphQL operations using Codegen.

  For more information on how to add types to your queries, see [the `@shopify/api-codegen-preset` documentation](../../api-clients/api-codegen-preset).

### Patch Changes

- Updated dependencies [d3e4b5e]
  - @shopify/shopify-app-session-storage@2.0.3

## 2.2.0

### Minor Changes

- d92f828: Refactor AuthStrategy to extract OAuth authorization code flow behaviour into a separate class.

### Patch Changes

- 8c36e82: Fixing a bug in the GraphQL client that could cause specific builds to fail, because we used `query` for both the function and argument names.
- 9d0fc6f: Now `authenticate.webhook(request);` will return 401 Unauthorized when webhook HMAC validation fails.
- 3685bd4: Bump shopify-api to ^8.1.1
- Updated dependencies [3685bd4]
  - @shopify/shopify-app-session-storage@2.0.2

## 2.1.0

### Minor Changes

- f34eefd: Added v3_authenticatePublic feature flag to remove `authenticate.public(request)`.

  Apps can opt in to the new future at any time, so this is not a breaking change until version 3.

    <details>
      <summary>See an example</summary>

  Without the `v3_authenticatePublic` future flag the deprecated `authenticate.public(request)` is supported:

  ```ts
  await authenticate.public.checkout(request);
  await authenticate.public.appProxy(request);

  // Deprecated.  Use authenticate.public.checkout(request) instead
  await authenticate.public(request);
  ```

  With the `v3_authenticatePublic` future flag enabled the deprecated `authenticate.public(request)` is not supported:

  ```ts
  await authenticate.public.checkout(request);
  await authenticate.public.appProxy(request);
  ```

    </details>

## 2.0.2

### Patch Changes

- ee7114a: Fixed the errorBoundary to work with new cases in Remix v2. Thank you @btomaj!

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

### Minor Changes

- a1b3393: Added support for `future` flags in the `shopifyApp` function, with a `v3_webhookContext` flag to have `authenticate.webhook` return a standard `admin` context, instead of a different type.

  Apps can opt in to the new future at any time, so this is not a breaking change (yet).

  <details>
    <summary>See an example</summary>

  Without the `v3_webhookContext` flag, `graphql` provides a `query` function that takes the query string as the `data` param.
  When using variables, `data` needs to be an object containing `query` and `variables`.

  ```ts
  import {json, ActionFunctionArgs} from '@remix-run/node';
  import {authenticate} from '../shopify.server';

  export async function action({request}: ActionFunctionArgs) {
    const {admin} = await authenticate.webhook(request);

    const response = await admin?.graphql.query<any>({
      data: {
        query: `#graphql
        mutation populateProduct($input: ProductInput!) {
          productCreate(input: $input) {
            product {
              id
            }
          }
        }`,
        variables: {input: {title: 'Product Name'}},
      },
    });

    const productData = response?.body.data;
    return json({data: productData.data});
  }
  ```

  With the `v3_webhookContext` flag enabled, `graphql` _is_ a function that takes in the query string and an optional settings object, including `variables`.

  ```ts
  import {ActionFunctionArgs} from '@remix-run/node';
  import {authenticate} from '../shopify.server';

  export async function action({request}: ActionFunctionArgs) {
    const {admin} = await authenticate.webhook(request);

    const response = await admin?.graphql(
      `#graphql
      mutation populateProduct($input: ProductInput!) {
        productCreate(input: $input) {
          product {
            id
          }
        }
      }`,
      {variables: {input: {title: 'Product Name'}}},
    );

    const productData = await response.json();
    return json({data: productData.data});
  }
  ```

  </details>

### Patch Changes

- afb0a7d: Updating Remix dependencies to v2.
- a69d6fc: Updating dependency on @shopify/shopify-api to v.8.0.1
- Updated dependencies [f837060]
- Updated dependencies [a69d6fc]
  - @shopify/shopify-app-session-storage@2.0.0

## 1.3.0

### Minor Changes

- 6ac6832: Added the storefront GraphQL client.

  The storefront API client can be accessed in two ways

  <details>
    <summary>App Proxy</summary>

  ```ts
  import {json} from '@remix-run/node';
  import {authenticate} from '~/shopify.server';

  export async function loader({request}) {
    const {storefront} = await authenticate.public.appProxy(request);
    const response = await storefront.graphql('{blogs(first: 10) {nodes{id}}}');

    return json(await response.json());
  }
  ```

  </details>

  <details>
    <summary>Unauthenticated Storefront</summary>

  ```ts
  import {json} from '@remix-run/node';
  import {unauthenticated} from '~/shopify.server';
  import {customAuthenticateRequest} from '~/helpers';

  export async function loader({request}) {
    await customAuthenticateRequest(request);

    const {storefront} = await unauthenticated.storefront(
      'my-shop.myshopify.com',
    );
    const response = await storefront.graphql('{blogs(first: 10) {nodes{id}}}');

    return json(await response.json());
  }
  ```

  </details>

### Patch Changes

- 64fe70b: Allow all billing config overrides at request time.

  <details>
    <summary>Override billing configs when calling <code>request</code></summary>

  ```ts
  import {json} from '@remix-run/node';
  import {authenticate} from '~/shopify.server';

  export async function loader({request}) {
    const {billing} = await authenticate.admin(request);

    await billing.require({
      plans: ['plan1', 'plan2'],
      onFailure: async () =>
        await billing.request({
          plan: 'plan1',
          trialDays: 5, // Override the trialDays config value
        }),
    });

    return json(await response.json());
  }
  ```

  </details>

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage@1.1.10

## 1.2.1

### Patch Changes

- bffcee9: Fix type error. Previously `authenticate.appProxy()` was typed as if it could return an object without session and admin properties. This was incorrect. Those properties will always exist, they may just be undefined.

## 1.2.0

### Minor Changes

- 43e7058: Added `authenticate.public.appProxy()` for authenticating [App Proxy](https://shopify.dev/docs/apps/online-store/app-proxies) requests.

  <details>
    <summary>Returning a liquid response</summary>

  ```ts
  // app/routes/**\/.ts
  import {authenticate} from '~/shopify.server';

  export async function loader({request}) {
    const {liquid, admin} = authenticate.public.appProxy(request);

    return liquid('Hello {{shop.name}}');
  }
  ```

  </details>

  <details>
    <summary>Using the Admin GraphQL API</summary>

  ```ts
  // app/routes/**\/.ts
  import {authenticate} from '~/shopify.server';

  export async function loader({request}) {
    const {liquid, admin} = authenticate.public.appProxy(request);

    const response = await admin.graphql('QUERY');
    const json = await response.json();

    return json(json);
  }
  ```

  </details>

- 43e7058: Copied `authenticate.public()` to `authenticate.public.checkout()` and marked `authenticate.public()` as deprecated. `authenticate.public()` will continue to work until v3

### Patch Changes

- 0acfd52: Remove trailing slashes from shop domains when handling login form requests.
- 19696a0: Fixed an issue when running the app behind a reverse proxy that rewrites the `Host` header, where the bounce flow redirect (to ensure the id_token search param is present) relied on the incoming request URL and pointed to the internal host rather than the external one.
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage@1.1.9

## 1.1.0

### Minor Changes

- 370fc5e: - Internally rearranged source files to create a better separation between backend and frontend code, so we can add frontend-specific exports.
  - A new export path `@shopify/shopify-app-remix/react` will now contain those frontend exports.
  - The existing server code will be moved to `@shopify/shopify-app-remix/server`, but the root import will still work until the next major release in the future.

- 7bc32b1: Added a way to get an admin context without authenticating.

  **Warning** This should only be used for Requests that do not originate from Shopify.
  You must do your own authentication before using this method.

  <details>
    <summary>See an example</summary>

  ```ts
  // app/shopify.server.ts
  import {shopifyApp} from '@shopify/shopify-app-remix';
  import {restResources} from '@shopify/shopify-api/rest/admin/2023-04';

  const shopify = shopifyApp({
    restResources,
    // ...etc
  });

  export default shopify;

  // app/routes/\/.jsx
  import {json} from '@remix-run/node';
  import {authenticateExternalRequest} from '~/helpers/authenticate';
  import shopify from '../../shopify.server';

  export async function loader({request}) {
    const shop = await authenticateExternalRequest(request);
    const {admin, session} = await shopify.unauthenticated.admin(shop);

    return json(await admin.rest.resources.Product.count({session}));
  }
  ```

  </details>

- 191241b: Adding a new `redirect` helper to the `EmbeddedAdminContext` type, which will be able to redirect to the given URL regardless of where an embedded app request is being served.

  You can also use it to redirect to an external page out of the Shopify Admin by using the `target` option.

  <details>
    <summary>See an example</summary>

  ```ts
  export const loader = async ({request}) => {
    const {redirect} = await authenticate.admin(request);

    return redirect('https://www.example.com', {target: '_top'});
  };
  ```

  </details>

- f5f1f83: Adding `AppProvider` component to abstract Shopify-specific app setup on the frontend side.
  This makes it easier for apps to set up the components it needs to work with Shopify.

  <details>
    <summary>See an example</summary>

  To make use of this in the Remix app template, you can update your `app/routes/app.jsx` file's `App` component from

  ```ts
  export default function App() {
    const {apiKey, polarisTranslations} = useLoaderData();

    return (
      <>
        <script
          src="https://cdn.shopify.com/shopifycloud/app-bridge.js"
          data-api-key={apiKey}
        />
        <ui-nav-menu>
          <Link to="/app" rel="home">
            Home
          </Link>
          <Link to="/app/additional">Additional page</Link>
        </ui-nav-menu>
        <PolarisAppProvider
          i18n={polarisTranslations}
          linkComponent={RemixPolarisLink}
        >
          <Outlet />
        </PolarisAppProvider>
      </>
    );
  }

  /** @type {any} */
  const RemixPolarisLink = React.forwardRef((/** @type {any} */ props, ref) => (
    <Link {...props} to={props.url ?? props.to} ref={ref}>
      {props.children}
    </Link>
  ));
  ```

  to

  ```ts
  import {AppProvider} from '@shopify/shopify-app-remix/react';

  export default function App() {
    const {apiKey} = useLoaderData();

    return (
      <AppProvider isEmbeddedApp apiKey={apiKey}>
        <ui-nav-menu>
          <Link to="/app" rel="home">
            Home
          </Link>
          <Link to="/app/additional">Additional page</Link>
        </ui-nav-menu>
        <Outlet />
      </AppProvider>
    );
  }
  ```

  </details>

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- 14e8019: Enable `authenticate.public` to handle post-purchase extension requests by supporting extra CORS headers and fixing session token verification.
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage@1.1.8

## 1.0.4

### Patch Changes

- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- ebce92f: Re-export ApiVersion object from shopify-api
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage@1.1.7

## 1.0.3

### Patch Changes

- e9cefea: Fixing issue when authenticating requests without a `shop` search param to non-embedded apps.

## 1.0.2

### Patch Changes

- 2d087a4: authenticate.webhook now returns context when there is no session for the corresponding shop instead of throwing a 404 Response

## 1.0.1

### Patch Changes

- 92205c2: Fixing small issue in the README

## 1.0.0

Initial release of the @shopify/shopify-app-remix package 🎉
