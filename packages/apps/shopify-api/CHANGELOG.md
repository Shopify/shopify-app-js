# Changelog

## 15.3.0

### Minor Changes

- 3306b67: Verify per-attempt RFC 9421 (`tag="shopify-webhook-v1"`) webhook signatures with `Content-Digest` and a 5-minute replay window (30s clock skew), falling back to legacy `[X-]Shopify-Hmac-SHA256` only when no `shopify-webhook-v1` signature is present. Adds optional `webhookKeyId` config and per-call `keyId` override for custom key IDs.

## 15.2.0

### Minor Changes

- e4aa34c: `createClientAssertion` now signs with ML-DSA-65 keys, the post-quantum algorithm that Shopify accepts for client assertion keys. Pass an ML-DSA-65 private `CryptoKey`, and the assertion's `alg` is `ML-DSA-65` (RFC 9964). This needs a runtime whose Web Crypto API implements ML-DSA, such as Node.js 24.7 or later; on Node.js 22 and Cloudflare Workers, keep signing with an RSA key of 3072 bits or more. ML-DSA-44 and ML-DSA-87 keys throw `InvalidClientAssertionError`, because Shopify accepts only ML-DSA-65.
- 30a321c: `createClientAssertion` now logs a one-time deprecation warning per process when signing with an `ES256` (ECDSA P-256) key or an RSA key shorter than 3072 bits (2048 to 3071 bits), recommending rotation to an `ML-DSA-65` key or an RSA key of at least 3072 bits. Existing registered `ES256` and 2048-to-3071-bit RSA keys continue to sign valid JWTs without breaking changes.

## 15.1.5

### Patch Changes

- 74c1d3a: Harden request validation:

  - `shopify.webhooks.validate`, `shopify.webhooks.process`, `shopify.flow.validate`, and `shopify.fulfillmentService.validate` now reject a request when its body isn't a JSON object that starts with `{`. If any of your webhook subscriptions deliver XML, switch them to JSON before you upgrade.
  - `shopify.utils.validateHmac` now rejects an app proxy request when `shop` isn't a valid shop domain, when `logged_in_customer_id` contains anything but digits, and when the request repeats `logged_in_customer_id`, `path_prefix`, `shop`, or `timestamp`, or has more than one place in its query string where those parameters could start. A query parameter of your own whose name ends in one of those names is still accepted unless it sorts where it could be read as that parameter: `customer_timestamp` is accepted, and `start_timestamp`, which sorts between `shop` and `timestamp`, is rejected. Rename a parameter that is rejected. It also now sorts query parameters the way Shopify does, so a request is no longer rejected when a parameter name starts with an upper-case letter, or extends another name with a digit, such as `tag` and `tag2`.
  - `shopify.auth.callback` now reads `shop` and `code` from the same query values it checks the HMAC against, and throws `InvalidOAuthError` when the callback repeats a query parameter.

- 74c1d3a: Improve redaction:

  - The `InvalidJwtError` that `shopify.session.decodeSessionToken` throws no longer has the session token in its message.

- 74c1d3a: Misc changes:

  - REST resources now percent-encode IDs before adding them to the request path, and throw a `RestResourceError` when an ID is `.` or `..`. `find()` now also throws a `RestResourceError` when the resource's own ID is missing or empty, instead of requesting the list endpoint.
  - REST resources now ignore `__proto__` and `constructor` keys in the data they load.
  - The REST client now always calls the shop over HTTPS. The `hostScheme` setting only applies to your app's own URL.
  - `billing.createUsageRecord` now sends the `idempotencyKey` you pass to Shopify, so repeating a call with the same key doesn't create a second usage record.

## 15.1.4

### Patch Changes

- 3b47bf4: Harden methods that verify an admin id token.

## 15.1.3

### Patch Changes

- 184b467: Never include request bodies in HTTP debug logs for OAuth token requests.

## 15.1.2

### Patch Changes

- 2134336: Keep the request body of OAuth token endpoint calls out of HTTP debug logs for more forms of the endpoint URL, such as extra slashes, percent-encoded characters or a format suffix.

## 15.1.1

### Patch Changes

- 4893aae: Updated `@parcel/watcher`, ` isbot`, ` lossless-json`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies

  Update `mongodb` to ^7.8.0 to fix CVE-2026-119179 and SRV host-name validation. MongoDB server 4.4 or newer is required. The driver no longer applies `timeoutMS` or `timeoutMode`; use per-stage timeouts instead.

## 15.1.0

### Minor Changes

- f07e218: Support JWT client assertions in the client credentials grant.

  `shopify.auth.clientCredentials` now takes an optional `clientAssertion`. When you pass one, the request authenticates with the assertion and the app's client secret is never sent — the body carries only `client_id`, `grant_type`, `client_assertion_type`, and `client_assertion`. Calls that omit it keep using the configured client secret, unchanged.

  ```ts
  const {session} = await shopify.auth.clientCredentials({
    shop,
    clientAssertion: assertion,
  });
  ```

  An assertion can only be used once. Create a new assertion for each attempt.

  `shopify.auth.clientCredentials` now makes exactly one request and never follows a redirect, for both authentication modes. The request body carries the app's credentials, so following a redirect would hand them to another host. **Compatibility note:** this changes the existing client secret path. A `3xx` response from the access token endpoint, or an opaque redirect in runtimes that filter them, now raises an `HttpResponseError` instead of being followed. The host the request is sent to is unchanged — `domainTransformations` and any other routing configuration still apply as before. If you replace the fetch implementation with `setAbstractFetchFunc`, it must honour `redirect: 'manual'` and must not retry. One that follows a redirect anyway is detected afterwards, through `response.redirected`, and raises an error saying the credentials may already have reached the redirect target.

  **Limitation:** this applies to `clientCredentials` only. The library's other calls that post the client secret to `/admin/oauth/access_token` — `auth.callback`, `tokenExchange`, `refreshToken` and `migrateToExpiringToken` — still follow a redirect from that endpoint, so this release does not make "the library never forwards credentials through a redirect" true everywhere.

  You can sign the assertion yourself, for example in a KMS, or use the new `shopify.auth.createClientAssertion`:

  ```ts
  const assertion = await shopify.auth.createClientAssertion({
    shop: 'example.myshopify.com',
    kid: 'production-2026-10',
    privateKey,
  });
  ```

  The same function is exported from the package root as `createClientAssertion`, for code that holds a key but has no `shopifyApi` object.

  It signs one assertion with a `CryptoKey` your app owns and keeps nothing: it stores no key, caches no assertion, and makes no network request. It picks `RS256` or `ES256` from the key — RSASSA-PKCS1-v1_5 with SHA-256 and a modulus of at least 2048 bits, or ECDSA P-256 — and rejects anything else. See [the `createClientAssertion` documentation](./docs/reference/auth/createClientAssertion.md) for the claims it sets.

## 15.0.1

### Patch Changes

- 79671d2: Set the `HttpOnly` flag on cookies by default, including the OAuth state and session cookies, so browser JavaScript can no longer read them. Pass `httpOnly: false` to opt out. Boolean cookie attributes are now written as flags, so `secure=true` is now just `secure`.
- Updated dependencies [d7be864]
  - @shopify/graphql-client@2.0.1
  - @shopify/admin-api-client@2.0.1
  - @shopify/storefront-api-client@2.0.1

## 15.0.0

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

## 14.0.1

### Patch Changes

- 8689457: Redact OAuth credentials from HTTP debug logs. The request body of OAuth token endpoint calls is no longer written to the debug log, and credential headers (`Authorization`, `Cookie`, `Set-Cookie`, `X-Shopify-Access-Token`, `Shopify-Storefront-Private-Token`, `X-Shopify-Storefront-Access-Token`) are replaced with `****` in API client debug logs.

## 14.0.0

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

### Minor Changes

- c439dab: Add `cookiePath` config option for multi-shop non-embedded apps

  Non-embedded apps that need to support multiple shops simultaneously in
  separate browser tabs were affected by a cookie collision: all shops shared
  a single `shopify_app_session` cookie at `path=/`, so authenticating a new
  shop would silently overwrite the previous shop's session.

  The new optional `cookiePath` config option lets you scope the session
  cookie to a shop-specific URL prefix, so each shop's cookie coexists
  independently in the browser.

  ```ts
  // Static path (default behaviour, unchanged)
  cookiePath: '/';

  // Factory function — recommended for multi-shop apps
  cookiePath: (session) => `/shops/${session.shop}/`;
  ```

  **Requirement:** the configured path must match your app's URL structure.
  Each shop must be served under a distinct URL prefix for the browser to
  deliver the correct cookie per request.

- 45f1a4b: Add REST resources for API version 2026-07

### Patch Changes

- c7ab037: Updated `isbot`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies
- 6675463: Fix HMAC verification failure when query parameter values contain spaces. `URLSearchParams.toString()` encodes spaces as `+` (application/x-www-form-urlencoded), but Shopify signs using percent-encoding (`%20`). The mismatch caused `api.utils.validateHmac()` to return `false` for valid requests with space-containing params.
- 857c598: Harden app proxy authentication by rejecting repeated security parameters while preserving repeated application query parameters. App proxy HMAC validation now consumes structured URL search parameters in the shared API package.
- Updated dependencies [493094d]
  - @shopify/graphql-client@2.0.0
  - @shopify/admin-api-client@2.0.0
  - @shopify/storefront-api-client@2.0.0

## 13.1.0

### Minor Changes

- 9264a64: Add REST resources for API version 2026-04
- e4db082: Add `webhookId` (`shopify-webhook-id`) as a required field on Events webhooks. This is the true idempotency key for webhook deliveries. Previously, only `eventId` was extracted for Events webhooks and was used as a fallback for `webhookId` in downstream packages. This is no longer true. Both fields now coexist and represent distinct values.

### Patch Changes

- e510582: Updated `@graphql-codegen/introspection`, ` @graphql-codegen/typescript`, ` isbot` dependencies
- 832fad0: Updated `isbot` dependencies
- 6c95ae1: Use a cookie-specific derived key when signing OAuth state and session cookies instead of signing them directly with the app API secret. This prevents signed OAuth state cookies from being reused as valid Shopify webhook HMACs. OAuth state values are also now generated with 32 random bytes encoded as hex.

  Token-exchange-only flows that do not use signed OAuth/session cookies are not affected.

- 7ec655a: Fix TypeScript type errors for consumers using ES2024+ lib targets

  Widen `ArrayBuffer` parameter types to `ArrayBuffer | Uint8Array` in crypto
  utilities and safe-compare, fixing TS2345 errors introduced by TypeScript 5.7's
  generic `Uint8Array<ArrayBuffer>` type.

## 13.0.0

### Major Changes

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

- 0bb7837: Removed support for older API versions: 2022-10, 2023-01, 2023-04, 2023-07, 2023-10, 2024-01, 2024-04, 2024-07.

  The corresponding `ApiVersion` enum values and REST resource directories have been removed.
  Apps using these versions must update to `2024-10` or later.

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

- 4c1789b: Updated `@graphql-codegen/typescript`, ` @parcel/watcher`, ` isbot` dependencies
- d5ae946: Publish TypeScript source files to npm so "Go to Definition" in IDEs navigates to real source code instead of compiled `.d.ts` declaration files. Source maps already pointed to the correct paths — the source files just weren't included in the published packages.
- Updated dependencies [df81075]
- Updated dependencies [d5ae946]
  - @shopify/graphql-client@1.4.2
  - @shopify/admin-api-client@1.1.2
  - @shopify/storefront-api-client@1.0.10

## 12.3.0

### Minor Changes

- 0fa5ef7: Add REST version 2026-01

### Patch Changes

- 60dc5ce: Updated `isbot` dependencies

## 12.2.0

### Minor Changes

- f1af47e: This change introduces full support for OAuth refresh tokens in the `@shopify/shopify-api` package, enabling apps to use expiring access tokens and rotate them securely.
  - **Session Model Updates**: The `Session` class now includes properties to store refresh token information:
    - `refreshToken`: The refresh token string.
    - `refreshTokenExpires`: The date when the refresh token expires.
    - Serialization logic has been updated to persist these fields.
  - **New Auth Methods**:
    - `shopify.auth.refreshToken`: A new method to exchange a refresh token for a new access token.
    - `shopify.auth.migrateToExpiringToken`: A helper method to migrate existing non-expiring offline tokens to expiring tokens.
  - **Token Exchange Updates**:
    - The `tokenExchange` method now accepts an `expiring` parameter to request expiring access tokens.

  ```ts
  // Migrating a non-expiring token
  const {session} = await shopify.auth.migrateToExpiringToken({
    shop: 'my-shop.myshopify.com',
    nonExpiringOfflineAccessToken: 'shpo_...',
  });

  // Refreshing an expired token
  const {session: newSession} = await shopify.auth.refreshToken({
    shop: session.shop,
    refreshToken: session.refreshToken,
  });

  console.log(newSession.accessToken); // New access token
  console.log(newSession.refreshToken); // New refresh token
  ```

### Patch Changes

- a6a13bf: Updated `lossless-json` dependencies

## 12.1.2

### Patch Changes

- 98f1be9: Add Web API and CF Worker adapter intialized constants for aggressive tree-shakers

  For example with the web-api adapter:

  ```ts
  // Instead of just:
  import '@shopify/shopify-api/adapters/web-api';

  // You can now also import:
  import {webApiAdapterInitialized} from '@shopify/shopify-api/adapters/web-api';
  import {shopifyApi} from '@shopify/shopify-api';

  // And check the adapter is initialized, which forces bundlers to keep the import
  if (!webApiAdapterInitialized) {
    throw new Error('Failed to initialize web API adapter');
  }
  ```

## 12.1.1

### Patch Changes

- b3716f8: Add back in correctly removed REST resources

## 12.1.0

### Minor Changes

- a6c4fed: Add 2025-10 REST resources

## 12.0.0

### Major Changes

- dc41d09: Swapped `jsonwebtoken` dependency for `jose`

  If you use the `getJwt` function, it is now async.

  Before

  ```javascript
  import {getJwt} from '@shopify/shopify-api/test-helpers';

  describe(() => {
    it('tests something', () => {
      const jwt = getJwt(TEST_SHOP_NAME, API_KEY, API_SECRET_KEY);

      //...etc
    });
  });
  ```

  After:

  ```javascript
  import {getJwt} from '@shopify/shopify-api/test-helpers';

  describe(() => {
    it('tests something', async () => {
      const jwt = await getJwt(TEST_SHOP_NAME, API_KEY, API_SECRET_KEY);

      //...etc
    });
  });
  ```

  This change gives you smaller packages and more standards compliance.

- c3005a6: REST API IDs change from number to string
  - **BREAKING**: All REST API responses now return ID properties as `string` instead of `number` to prevent precision loss for IDs approaching JavaScript's MAX_SAFE_INTEGER (2^53-1). This affects both REST resources and the REST client.

    #### What Changed
    - All `id` properties changed from `number` to `string`
    - All `*_id` properties (like `product_id`, `customer_id`) changed from `number` to `string`
    - All `*_ids` array properties (like `variant_ids`) changed from `number[]` to `string[]`

    #### Affected APIs
    - **REST Resources**: `Product.find()`, `Order.save()`, etc.
    - **REST Client**: Direct usage of `shopify.clients.Rest`

    #### Why This Change
    - Shopify IDs are 64-bit integers that can exceed JavaScript's safe integer limit
    - IDs beyond 2^53-1 lose precision when stored as numbers
    - Prevents data corruption for merchants with large IDs

    #### Migration Examples

    **REST Resources:**

    ```typescript
    // Before (v11)
    const product = await shopify.rest.Product.find({session, id: 123});
    if (product.id === 123) {
    }

    // After (v12)
    const product = await shopify.rest.Product.find({session, id: '123'});
    if (product.id === '123') {
    }
    ```

    **REST Client:**

    ```typescript
    // Before (v11)
    const client = new shopify.clients.Rest({session});
    const response = await client.get({path: 'products/123'});
    if (response.body.product.id === 123) {
    }

    // After (v12)
    const client = new shopify.clients.Rest({session});
    const response = await client.get({path: 'products/123'});
    if (response.body.product.id === '123') {
    } // ID is now a string
    ```

    #### Migration Guide

    See [MIGRATION_GUIDE_V12.md](./MIGRATION_GUIDE_V12.md) for detailed migration instructions.

    #### Backward Compatibility
    - Methods still accept numeric IDs as parameters (automatically converted to strings)
    - Uses lossless-json parsing to preserve precision for large IDs
    - No manual conversion needed for API responses

- dc41d09: Require Node >= v20.10.0. Remove crypto dependency in favor of globalThis.crypto

  If you are using Node, make sure you are using Node version 20 or above

  If you are using `setCrypto` from `'@shopify/shopify-api'` you can remove this code.

- a5be0d0: Removed the `v10_lineItemBilling` and `lineItemBilling` future flags.

  ## If you've adopted either flag

  If you have already adopted either of these flags you only need to remove the flags from your shopifyApi config.

  Before

  ```ts
  import {shopifyApi} from '@shopify/shopify-api';

  const shopify = shopifyApi({
    future: {
      lineItemBilling: true, // Or v10_lineItemBilling: true
    },
    // ...
  });
  ```

  After:

  ```ts
  import {shopifyApi} from '@shopify/shopify-api';

  const shopify = shopifyApi({
    // ...
  });
  ```

  ## If you have not adopted either flag

  If your shopifyApi config does not contain `future.lineItemBilling` or `future.v10_lineItemBilling` you need may need to change your billing configs:

  Before:

  ```ts
  const shopify = shopifyApi({
    // ...
    billing: {
      'My billing plan': {
        interval: BillingInterval.Every30Days,
        amount: 30,
        currencyCode: 'USD',
        replacementBehavior: BillingReplacementBehavior.ApplyImmediately,
        discount: {
          durationLimitInIntervals: 3,
          value: {
            amount: 10,
          },
        },
      },
    },
  });
  ```

  After:

  ```ts
  const shopify = shopifyApi({
    // ...
    billing: {
      'My billing plan': {
        replacementBehavior: BillingReplacementBehavior.ApplyImmediately,
        lineItems: [
          {
            interval: BillingInterval.Every30Days,
            amount: 30,
            currencyCode: 'USD',
            discount: {
              durationLimitInIntervals: 3,
              value: {
                amount: 10,
              },
            },
          },
        ],
      },
    },
  });
  ```

- 48d3631: The `LATEST_API_VERSION` and `RELEASE_CANDIDATE_API_VERSION` constants have been removed from the package. The `apiVersion` parameter is now **required** in the `shopifyApp` configuration.

  We are making this change to ensure the API versions do not change without the developer explicitly opting into the new version. This removes the potential for apps to break unexpectedly and should reduce overall maintenance.

  ### Migration Steps

  **Before:**

  ```typescript
  import {shopifyApi, LATEST_API_VERSION} from '@shopify/shopify-api';

  const shopify = shopifyApi({
    apiVersion: LATEST_API_VERSION,
    // ...
  });
  ```

  **After:**

  ```typescript
  import {shopifyApi, ApiVersion} from '@shopify/shopify-api';

  const shopify = shopifyApi({
    apiVersion: ApiVersion.July25,
    // ...
  });
  ```

### Patch Changes

- 6606d39: Fix adapter initialization issues with modern bundlers (Vite, Webpack) in SSR frameworks

  Adds `sideEffects` configuration to package.json to prevent bundlers from incorrectly tree-shaking adapter initialization code. This resolves the "Missing adapter implementation for 'abstractRuntimeString'" error that occurred when using the library with Nuxt 3, TanStack Start, and other frameworks.

  The adapters use side effects to initialize runtime functions, and modern bundlers were optimizing these away, causing runtime errors. The fix ensures these critical initialization side effects are preserved during the bundling process.

  Some bundlers may still tree-shake pure side-effect imports. If you encounter issues after this update, you can use the newly
  exported `nodeAdapterInitialized` constant to ensure the adapter is loaded:

  ```javascript
  // Instead of just:
  import '@shopify/shopify-api/adapters/node';

  // You can now also import and check:
  import {nodeAdapterInitialized} from '@shopify/shopify-api/adapters/node';
  import {shopifyApi} from '@shopify/shopify-api';

  // Optional: Ensure adapter is initialized (forces bundlers to keep the import)
  if (!nodeAdapterInitialized) {
    throw new Error('Node adapter not initialized');
  }

  const shopify = shopifyApi({
    // your config
  });
  ```

- 7d8aa81: # Remove deprecated package

  Removes the deprecated `@shopify/network` package. No change in functionality.

- 089f4fd: Update loggings for session utils
- dc41d09: Remove node-fetch from the node adapter since Node >=20 supports globalThis.fetch

## 11.14.1

### Patch Changes

- 818450f: Update docs

## 11.14.0

### Minor Changes

- 3d9457f: Add 2025-07 REST Resources

### Patch Changes

- 447348f: Resolve bug with signal option on requests
- e298a0c: Fix issue with missing sourcemaps
- 25bf95f: Export RestClient from lib/clients/types
- Updated dependencies [056f464]
- Updated dependencies [447348f]
- Updated dependencies [e298a0c]
  - @shopify/graphql-client@1.4.1
  - @shopify/admin-api-client@1.1.1
  - @shopify/storefront-api-client@1.0.9

## 11.13.0

### Minor Changes

- b05d09b: # Add Logging for Shopify GraphQL Admin API Deprecated Reason

  Enable logging to now show any detected detected deprecations from the Shopify GraphQL Admin API.

  For more information about deprecation detection see the [Shopify.dev Changelog](https://shopify.dev/changelog/graphql-return-actual-deprecation-reasons)

  ## Example Usage

  ### [@shopify/shopify-api](https://github.com/Shopify/shopify-app-js/blob/main/packages/apps/shopify-api/#readme)

  Enable logging for `httpRequests` to now show any detected deprecations from the Shopify GraphQL Admin API.

  ```js
  const shopify = shopifyApi({
    apiKey: 'APIKeyFromPartnersDashboard',
    apiSecretKey: 'APISecretFromPartnersDashboard',
    logger: {
      httpRequests: true // Enable httpRequest logging
    }
    ...
  ```

  ### [@shopify/admin-api-client](https://github.com/Shopify/shopify-app-js/blob/main/packages/api-clients/admin-api-client/#readme)

  Enable logging to now show any detected deprecations from the Shopify GraphQL Admin API.

  ```js
  import {createAdminApiClient} from '@shopify/admin-api-client';

  const client = createAdminApiClient({
    storeDomain: 'your-shop-name.myshopify.com',
    apiVersion: '2025-01',
    accessToken: 'your-admin-api-access-token',
    logger: (logContent: LogContent) => {
      switch (logContent.type) {
        case 'HTTP-Response': {
          const responseLog: HTTPResponseLog['content'] = logContent.content;
          console.debug('Received response for HTTP request', {
            requestParams: JSON.stringify(responseLog.requestParams),
            response: JSON.stringify(responseLog.response),
          });
          break;
        }
        case 'HTTP-Retry': {
          const responseLog: HTTPRetryLog['content'] = logContent.content;
          console.info('Retrying HTTP request', {
            requestParams: JSON.stringify(responseLog.requestParams),
            retryAttempt: responseLog.retryAttempt,
            maxRetries: responseLog.maxRetries,
            response: JSON.stringify(responseLog.lastResponse),
          });
          break;
        }
        case 'HTTP-Response-GraphQL-Deprecation-Notice': {
          const responseLog: HTTPResponseGraphQLDeprecationNotice['content'] = logContent.content;
          console.warn('Received response containing Deprecated GraphQL Notice', {
            requestParams: JSON.stringify(responseLog.requestParams),
            deprecationNotice: responseLog.deprecationNotice,
          });
          break;
        }
        default: {
          console.debug(`HTTP request event: ${logContent.content}`);
          break;
        }
      }
    };
  });
  ```

### Patch Changes

- 6aed7c0: Updated `uuid` dependencies
- 5926c00: Updated `isbot` dependencies
- cbe1c10: Updated `isbot` dependencies
- f8da2d3: Log HTTP Response objects

  Resolves a bug where HTTP Response objects were not being logged correctly. Now when `httpRequests` is enabled, the response object is logged as a plain object.

  ```
  // shopify.server
  shopifyApp(
  ...
  logger: {
      httpRequests: true,
  });
  ```

- Updated dependencies [b05d09b]
  - @shopify/admin-api-client@1.1.0
  - @shopify/graphql-client@1.4.0
  - @shopify/storefront-api-client@1.0.8

## 11.12.0

### Minor Changes

- 7a076ac: # Standardize App Subscription returns on billing operations

  Now all billing operations will return the same data, when returning App Subscriptions. Previously all operations returned the same type, but the underlying GraphQL requests returned different data. Now all operations will return the same data.

  Now all billing operations will return the following information when returning `AppSubscriptions`

  ```js
  export interface AppSubscription {
    /**
     * The ID of the app subscription.
     */
    id: string;
    /**
     * The name of the purchased plan.
     */
    name: string;
    /**
     * Whether this is a test subscription.
     */
    test: boolean;
    /**
     * The number of trial days for this subscription.
     */
    trialDays: number;
    /**
     * The date and time when the subscription was created.
     */
    createdAt: string;
    /**
     * The date and time when the current period ends.
     */
    currentPeriodEnd: string;
    /**
     * The return URL for this subscription.
     */
    returnUrl: string;

    /*
     * The line items for this plan. This will become mandatory in v10.
     */
    lineItems?: ActiveSubscriptionLineItem[];

    /*
     * The status of the subscription. [ACTIVE, CANCELLED, PENDING, DECLINED, EXPIRED, FROZEN, ACCEPTED]
     */
    status: "ACTIVE" | "CANCELLED" | "PENDING" | "DECLINED" | "EXPIRED" | "FROZEN" | "ACCEPTED"
  }
  ```

- ecacdf3: Adds 2025-04 REST resources

### Patch Changes

- 981c948: Update directory path
- Updated dependencies [981c948]
  - @shopify/storefront-api-client@1.0.7
  - @shopify/admin-api-client@1.0.8
  - @shopify/graphql-client@1.3.2

## 11.11.1

### Patch Changes

- Updated dependencies [4adbc2b]
  - @shopify/admin-api-client@1.0.7
  - @shopify/graphql-client@1.3.1
  - @shopify/storefront-api-client@1.0.6

## 11.11.0

### Minor Changes

- ea406d3: # Add release candidate API version
  Adds a constant that points to the [release candidate API version](https://shopify.dev/docs/api/usage/versioning#release-candidates).

  ```
  import { RELEASE_CANDIDATE_API_VERSION } from "@shopify/shopify-api";
  ```

## 11.10.0

### Minor Changes

- 85b4fb8: Add optional param with default to add buffer to session token active check

  Now by default a session will be considered non active if it is within 500ms of expiry.

### Patch Changes

- 7bb22bc: fix Shopify internal local app development

## 11.9.0

### Minor Changes

- 86a1df6: Introduces Client credentials token acquisition flow to `shopify-api-js` library

### Patch Changes

- 7aaa0a8: Convert all Money.amount returned from the Billing GraphQL API from string to number type
- Updated dependencies [4603b69]
  - @shopify/graphql-client@1.3.0
  - @shopify/admin-api-client@1.0.6
  - @shopify/storefront-api-client@1.0.5

## 11.8.1

### Patch Changes

- 7ff4467: Updates LATEST_API_VERSION to 2025-01

## 11.8.0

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

### Patch Changes

- 54eb408: Updated `isbot` dependencies
- a573a6c: Updated `isbot` dependencies
- 409597b: Updated `uuid` dependencies
- Updated dependencies [d3531c5]
  - @shopify/graphql-client@1.2.2
  - @shopify/admin-api-client@1.0.5
  - @shopify/storefront-api-client@1.0.4

## 11.7.0

### Minor Changes

- dc6b8ad: Adds 2025-01 Admin REST resources

### Patch Changes

- 6b71f39: Updated `express` dependencies
- 6681802: Updated `isbot` dependencies

## 11.6.1

### Patch Changes

- 6910d3d: Updated `tslib` dependencies

## 11.6.0

### Minor Changes

- 50634c0: Adds API to update the capped amount for a usage billing plan.

  A new billing helper function has been added to update the capped amount for a usage billing plan.

  ```ts
  const response = await shopify.billing.updateUsageCappedAmount({
    session,
    subscriptionLineItemId: 'gid://shopify/AppSubscriptionLineItem/1234567890',
    cappedAmount: {
      amount: 100,
      currencyCode: 'USD',
    },
  });
  console.log(response);
  ```

  Learn more about [App Billing](https://shopify.dev/docs/apps/launch/billing/subscription-billing).

- 5c01460: Adding toggle parameter flag to return implied scopes from Remix API Query by returning original scopes from AuthScopes instantiation

  Example:
  const scopes = new AuthScopes(['read_customers', 'write_customers', 'read_products', 'write_channels']);
  scopes.toArray() returns ['write_customers', 'read_products', 'write_channels']
  scopes.toArray(true) returns ['read_customers', 'write_customers', 'read_products', 'write_channels']

### Patch Changes

- 59896e3: Updated `isbot` dependencies
- 2e396f3: Updated `express` dependencies
- 5efb3a2: Updated `express` dependencies
- cd0b3e1: Updated `jose` dependencies
- bad62cc: Updated `tslib` dependencies
- 10f4fd0: Updated `jose` dependencies
- Updated dependencies [f38dfc0]
  - @shopify/graphql-client@1.2.1
  - @shopify/admin-api-client@1.0.4
  - @shopify/storefront-api-client@1.0.3

## 11.5.0

### Minor Changes

- 7a2e78a: Add October 2024 REST resources

### Patch Changes

- 18ee7e2: Updated `jose` dependencies
- 6bda2fc: Fix type declaration for payment_transaction
- Updated dependencies [97c31fb]
  - @shopify/admin-api-client@1.0.3

## 11.4.1

### Patch Changes

- 323bef3: Update documentation to make it clear when to use app-specific vs shop-specific webhooks and which methods/config uses which approach
- fb48795: Fix type error for the Application Charge rest resource

## 11.4.0

### Minor Changes

- 4e143ec: Adds ts-docs to header utils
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
- Updated dependencies [ada2cc3]
  - @shopify/graphql-client@1.2.0
  - @shopify/admin-api-client@1.0.2
  - @shopify/storefront-api-client@1.0.2

## 11.3.0

### Minor Changes

- e9b4f22: fixes/webhook-typesafety
- 8f92455: Test helpers and changes to enable automated unit and e2e testing for @shopify/shopify-app-remix

  See [documentation](./docs/guides/test-helpers.md) for examples on how to use these helper methods.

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

## 11.2.0

### Minor Changes

- 05fb23d: Added a new future flag `unstable_managedPricingSupport` to support apps using [Shopify managed pricing](https://shopify.dev/docs/apps/launch/billing/managed-pricing), which will:
  - Change `billing.check` to always return an object.
  - Change `billing.check` and `billing.subscription` to work without a billing config.
  - Allow calling charges with `billing.check` without a `plans` filter. The `hasActivePayment` value will be true if any purchases are found with the given filters.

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

- 192cc6b: Expose AuthScopes type
- 06793fb: Session is active if the scopes list includes the scopes received. Token wont be regenerated if the current includes additional scopes.
- 3a0a3d4: Improved code readability and execution time of cookie/header helper functions
- 3cf3c56: Updated dependency on the `jose` package.
  - @shopify/admin-api-client@1.0.1
  - @shopify/storefront-api-client@1.0.1

## 11.1.0

### Minor Changes

- ea7c05d: Added support for API version 2024-07

### Patch Changes

- 1de1f15: bump jose from 5.4.0 to 5.4.1

## 11.0.1

### Patch Changes

- 58fb360: Updated dependency on `uuid`
- 8eafd2b: Fixed creation of nested REST resource objects in the Remix package.

## 11.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- b5a4735: chore:robust-typesafe-error-handling
- 36e3c62: Add support for Node 22.

### Patch Changes

- d9f2601: Bump jose from 5.2.4 to 5.3.0
- 92b6772: Added an `is_default` field to `CustomerAddress` so it doesn't overlap with the existing `default()` method we provide in the class.

  Before:

  ```ts
  const address = await shopify.rest.CustomerAddress.find({session, id: 1234});
  // Boolean
  console.log(address.default);
  // Error - not a function
  await address.default();
  ```

  After:

  ```ts
  const address = await shopify.rest.CustomerAddress.find({session, id: 1234});
  // Boolean
  console.log(address.is_default);
  // Function
  await address.default();
  ```

  To prevent breaking existing apps, this only happens when the `customerAddressDefaultFix` flag is enabled.

- a42efff: Bump isbot from 5.1.4 to 5.1.6
- 9749f45: Handle empty responses to REST requests for DELETE endpoints gracefully, instead of throwing an error when parsing the JSON.
- Updated dependencies [36e3c62]
- Updated dependencies [6970109]
  - @shopify/admin-api-client@1.0.0
  - @shopify/storefront-api-client@1.0.0

## 10.0.0

### Major Changes

> [!NOTE]
> For more details on migrating to v10, please follow see the [migration guide](./docs/migrating-to-v10.md).

- 379206c: Webhook validation will now return a different `reason` value when the HMAC value is missing from the request. Instead of returning `WebhookValidationErrorReason.MissingHeaders` as it does for the other headers it validates, it will now return a new `WebhookValidationErrorReason.MissingHmac` error so this check matches other HMAC validations.

  If your app doesn't explicitly check for the error after calling `webhook.validate()`, you don't need to make any changes.

- 637c6c3: This `scopes` field on the API config object is now optional. If your app is using the new [managed install flow](https://shopify.dev/docs/apps/auth/installation), it is now recommended you omit the `scopes` property from the config object.
- 61576be: Changed the package's build process to produce both ESM and CJS outputs.

  While this should have no effect on most apps, if you're directly importing a file from the package, its path will have changed.
  Regular imports for package files remain unchanged.

  Before:

  ```ts
  import 'node_modules/@shopify/shopify-api/lib/clients/admin/graphql/client';
  import '@shopify/shopify-api/adapters/node';
  ```

  After:

  ```ts
  // Add `dist/esm|cjs/` before the file
  import 'node_modules/@shopify/shopify-api/dist/esm/lib/clients/admin/graphql/client';
  // Unchanged
  import '@shopify/shopify-api/adapters/node';
  ```

### Patch Changes

- 65325b8: Change v10_lineItemBilling flag to lineItemBilling
- 6f1a98e: Fixing REST resource `find()` methods to fail when missing all ids, instead of defaulting to the same behaviour as `all()`.
- 379206c: Postponed deprecating the GraphQL clients' `query` method because they haven't been deprecated for long enough. They'll be removed when v11 is released instead.
- Updated dependencies [715a120]
  - @shopify/storefront-api-client@0.3.4
  - @shopify/admin-api-client@0.2.9

## 9.7.2

### Patch Changes

- 16f52ee: Include error message into HttpRequestError
- 8c97e8a: Updated dependency on isbot

## 9.7.1

### Patch Changes

- a60c214: Fix type error in graphql error handler
- 513f9e6: Fixed an issue with the `RecurringApplicationCharge` REST resource currency type

## 9.7.0

### Minor Changes

- 3415a8c: Added support for the 2024-04 API version.
- c9dff9f: Add `Shop.current()` method to the REST resources

## 9.6.2

### Patch Changes

- b60c6c9: Fixes bug, that is returning the onlineAccessInfo field on the session, when the session if offline

## 9.6.1

### Patch Changes

- 96a0aab: Fix bug that was causing duplicate keys in Session when using FromPropertyArray with returnUserData = true

## 9.6.0

### Minor Changes

- b912ecd: Updates the Session class to handle the associated user information on the session object.

  Updates the Session `fromPropertyArray` to handle all user info fields. New optional argument `returnUserData`, (defaulted to `false`), will return the user data if it is apart of the property array. This will be defaulted to `true` in an upcoming version.

  <details>

  ```ts
  const sessionProperties = session.toPropertyArray(true);
  /*
    if sessionProperties has the following data...
    [
      ['id', 'online_session_id'],
      ['shop', 'online-session-shop'],
      ['state', 'online-session-state'],
      ['isOnline', true],
      ['scope', 'online-session-scope'],
      ['accessToken', 'online-session-token'],
      ['expires', 1641013200000],  // example = January 1, 2022, as number of milliseconds since Jan 1, 1970
      ['userId', 1],
      ['first_name', 'online-session-first-name'],
      ['last_name', 'online-session-last-name'],
      ['email', 'online-session-email'],
      ['locale', 'online-session-locale'],
      ['email_verified', false]
      ['account_owner', true,]
      ['collaborator', false],
      ],
   */

  const session = Session.fromPropertyArray(sessionProperties, true);
  /*
    ... then session will have the following data...
    {
      id: 'online_session_id',
      shop: 'online-session-shop',
      state: 'online-session-state',
      isOnline: true,
      scope: 'online-session-scope',
      accessToken: 'online-session-token',
      expires: 2022-01-01T05:00:00.000Z,  // Date object
      onlineAccessInfo: {
        associated_user: {
          id: 1,
          first_name: 'online-session-first-name'
          last_name: 'online-session-last-name',
          email: 'online-session-email',
          locale: 'online-session-locale',
          email_verified: false,
          account_owner: true,
          collaborator: false,
        },
      }
    }
   */
  ```

  </details>

  Updates the Session `toPropertyArray` to handle all user info fields. New optional argument `returnUserData`, (defaulted to `false`), will return the user data as part of property array object. This will be defaulted to `true` in an upcoming version.

  <details>

  ```ts
  const {session, headers} = shopify.auth.callback({
    rawRequest: req,
    rawResponse: res,
  });

  /*
    If session has the following data content...
    {
      id: 'online_session_id',
      shop: 'online-session-shop',
      state: 'online-session-state',
      isOnline: true,
      scope: 'online-session-scope',
      accessToken: 'online-session-token',
      expires: 2022-01-01T05:00:00.000Z,  // Date object
      onlineAccessInfo: {
        expires_in: 1,
        associated_user_scope: 'online-session-user-scope',
        associated_user: {
          id: 1,
          first_name: 'online-session-first-name',
          last_name: 'online-session-last-name',
          email: 'online-session-email',
          locale: 'online-session-locale',
          email_verified: true,
          account_owner: true,
          collaborator: false,
        },
      }
    }
   */

  const sessionProperties = session.toPropertyArray();
  /*
    ... then sessionProperties will have the following data...
     [
      ['id', 'online_session_id'],
      ['shop', 'online-session-shop'],
      ['state', 'online-session-state'],
      ['isOnline', true],
      ['scope', 'online-session-scope'],
      ['accessToken', 'online-session-token'],
      ['expires', 1641013200000],  // example = January 1, 2022, as number of milliseconds since Jan 1, 1970
      ['userId', 1], // New returns the user id under the userId key instead of onlineAccessInfo
      ['first_name', 'online-session-first-name'],
      ['last_name', 'online-session-last-name'],
      ['email', 'online-session-email'],
      ['locale', 'online-session-locale'],
      ['email_verified', false]
      ['account_owner', true,]
      ['collaborator', false],
      ],
   */
  ```

  </details>

- 87208ea: Add a context argument to webhooks process function to make it easier for Cloudflare apps (and others that might use a context object) to pass information to the handler.

## 9.5.1

### Patch Changes

- 1344258: Bumps jose from 5.2.2 to 5.2.3.

## 9.5.0

### Minor Changes

- 01371f7: Add function to authenticate fulfillment service requests

### Patch Changes

- 4e7c479: Show an INFO log for disabled future flags to encourage apps to migrate ahead of time, making major version bumps simpler.
- 13a230d: Enabled returning the full response object in `Customer.search()` and `GiftCard.search()`, so that apps can paginate through the results.
- f57712c: Refactor HMAC validation to use a common function.
- 01a803d: Reintroduced logging of HTTP requests for OAuth processes, which was incorrectly removed when the new clients were introduced.
  - @shopify/admin-api-client@0.2.8
  - @shopify/storefront-api-client@0.3.3

## 9.4.1

### Patch Changes

- @shopify/admin-api-client@0.2.7
- @shopify/storefront-api-client@0.3.2

## 9.4.0

### Minor Changes

- d6657e8: Return additional app subscription plan information, including the line item IDs

### Patch Changes

- 6eb8091: Updated dependency on `jose`
  - @shopify/admin-api-client@0.2.6
  - @shopify/storefront-api-client@0.3.1

## 9.3.2

### Patch Changes

- Updated dependencies [9df4bacf]
  - @shopify/storefront-api-client@0.3.0
  - @shopify/admin-api-client@0.2.5

## 9.3.1

### Patch Changes

- 661d52dd: Fix bug with creation of webhooks with subtopics

## 9.3.0

### Minor Changes

- 35e06823: Add webhook subtopic as an additional option field when creating webhook subscriptions

### Patch Changes

- fbae4bcc: Bumps compare-versions from 5.0.3 to 6.1.0.
- cc52aaca: Fix linked reference for session in token exchange docs
  - @shopify/admin-api-client@0.2.4
  - @shopify/storefront-api-client@0.2.4

## 9.2.0

### Minor Changes

- e2d4fee2: Update lineItemBilling future flag to v10. Current users of `unstable_lineItemBilling` will need to update to `v10_lineItemBilling` to continue using this feature.

  ```ts
  const shopify = shopifyApi({
    // ...
  future: {
    v10_lineItemBilling: true,
  });
  ```

### Patch Changes

- db7d9cff: Remove gating of the token exchange API behind the `unstable_tokenExchange` flag.

## 9.1.0

### Minor Changes

- 9c41d910: Added support for validating Flow extension requests, using `shopify.authenticate.flow`.

  Please see [the `flow` object documentation](./docs/reference/flow/README.md) for more information.

- 348b138a: Export GraphqlClient class from types

### Patch Changes

- 224fbf57: Fixed the types of the `balance` and `currency` fields in the `GiftCard` object.
- 0f0ffb8a: Updated global fetch types to more closely match reality
- Updated dependencies [0f0ffb8a]
  - @shopify/storefront-api-client@0.2.3
  - @shopify/admin-api-client@0.2.3

## 9.0.2

### Patch Changes

- 4d7f9a01: Update documentation with required shopifyApi params
- 1b4caf91: Return "body" field from GraphqlQueryError type
- Updated dependencies [b2414c2f]
  - @shopify/storefront-api-client@0.2.2
  - @shopify/admin-api-client@0.2.2

## 9.0.1

### Patch Changes

- fdd25e13: Fixed an issue in the `RestClient` class' `request` method, which was incorrectly made `private` instead of `protected.`
  - @shopify/admin-api-client@0.2.1
  - @shopify/storefront-api-client@0.2.1

## 9.0.0

### Major Changes

- 64f61414:

  > [!NOTE]
  > This change only affects apps that are using custom runtime adapters.
  > If you're using a default adapter from this package, you don't need to make this change.

  Changed `setAbstractFetchFunc` to accept a `fetch` API instead of one based on `NormalizedRequest` and `NormalizedResponse`.

  With this change, we can return a `Response` object for requests with the upcoming clients, which can help make the interface for requests more familiar to users.

  For more information and examples, see the [migration guide to v9](./docs/migrating-to-v9.md#changes-to-runtime-adapters).

- 7bd4be08: Rephrased `gdprTopics` to `privacyTopics` to account for other privacy regulations with data subject requests.

  This changes the name of the exported object.
  You can fix this by changing your `import` statements:

  Before:

  ```ts
  import {gdprTopics} from '@shopify/shopify-api';
  ```

  After:

  ```ts
  import {privacyTopics} from '@shopify/shopify-api';
  ```

### Minor Changes

- 83b15905: Allow access tokens to be marked as expired before actual expiry.
- 218f4521: Use the new GraphQL API clients in shopify-api to use all of the latest features, including automatic types for query / mutation return object and variables.

  For more information and examples, see the [migration guide to v9](./docs/migrating-to-v9.md#using-the-new-clients).

- 18781092: Updated shopify-api GraphQL clients' APIs to be closer to the underlying clients
- 4dd7612d: Underpinned the new REST client from `admin-api-client` into `shopify-api`, so apps can access it as a standalone client as well.
- 5e85e15b: Added support for the 2024-01 API version.
- 64cda80a: Add helpers to convert between shop admin URLs and legacy URLs. `sanitizeShop` utility method can now support shop admin URLs.

### Patch Changes

- Updated dependencies [88858305]
- Updated dependencies [218f4521]
- Updated dependencies [0286e7fe]
- Updated dependencies [18781092]
- Updated dependencies [2b9e06f6]
- Updated dependencies [194ddcf2]
- Updated dependencies [c9622cd7]
  - @shopify/admin-api-client@0.2.0
  - @shopify/storefront-api-client@0.2.0

## 8.1.1

### Patch Changes

- 880c9ddf: Add isExpired() and isScopeChanged() functions to Session class

## 8.1.0

### Minor Changes

- bf0664bb: Line Item Billing

  Now with the future flag `unstable_lineItemBilling` you can specify multiple line items in a single billing request. This will allow you to create a single billing request for a subscription with both recurring and usage based app billing.

  You will define the new billingConfig as follows.

  ```ts
  const shopify = shopifyApp({
    billing: {
      MultipleLineItems: {
        replacementBehavior: BillingReplacementBehavior.ApplyImmediately,
        trialDays: 7,
        lineItems: [
          {
            interval: BillingInterval.Usage,
            amount: 30,
            currencyCode: 'USD',
            terms: 'per 1000 emails',
          },
          {
            interval: BillingInterval.Every30Days,
            amount: 30,
            currencyCode: 'USD',
            discount: {
              durationLimitInIntervals: 3,
              value: {
                amount: 10,
              },
            },
          },
        ],
      },
    },
    futures: {
      unstable_lineItemBilling: true,
    },
  });
  ```

- eae5a4a8: Introduce token exchange API for fetching access tokens. This feature is currently unstable and is hidden behind the `unstable_tokenExchange` future flag.

  :exclamation: To learn more about Token Exchange, see [Performing OAuth](./docs/guides/oauth.md)

## 8.0.2

### Patch Changes

- 58a20daf: Changed LATEST_API_VERSION export to point to October23. Thanks @SeanMythen!

## 8.0.1

### Patch Changes

- c8eebf30: Fixing publishing process to prevent empty packages

## 8.0.0

### Major Changes

- 737838dd: Removed support for Node 14, and removed existing code deprecations.

  <!-- markdown-link-check-disable -->

  For details on what's changed in this version, please see the [V8 migration guide](./docs/migrating-to-v8.md).

  <!-- markdown-link-check-enable -->

### Minor Changes

- df5fb586: Added support for the `future` configuration option. This will allow apps to opt in to upcoming features without needing to install RC packages.
- cf60b3d1: Added support for the 2023-10 API version.

## 7.7.0

### Minor Changes

- 5da6add9 / 3382a958: Allow overriding billing configurations when requesting payment, so that apps can use different values for different requests.
- be262ba1: Allow using Session objects to create Storefront API clients that make requests using private access tokens.

### Patch Changes

- 8187031f: Fix CustomerAddress.all not returning anything

## 7.6.0

### Minor Changes

- d2df0b1b: validateHmac now accepts an optional second param. Use this to support HMAC validation for app proxy requests

## 7.5.2

### Patch Changes

- c2962537: Fix storefront client incorrectly setting private token as access token

## 7.5.1

### Patch Changes

- 6f075397: Allow not checking a session token payload's `aud` field to support tokens generated outside of the Shopify Admin.
- ce638203: Fixing host validation to work with unified admin shops

## 7.5.0

### Minor Changes

- 7a953a92: Adding support for 2023-07 API version

## 7.4.0

### Minor Changes

- 9735d0c3: Stop sending the privateMetafieldNamespaces field in webhook queries to avoid the API duplication warning, and added a new shopify.utils.versionPriorTo method to help with cases like this one where apps will need to stop doing something that was deprecated.
- 1d84c135: Add Web API runtime adapter

## 7.3.1

### Patch Changes

- a9ef2e20: Fix crypto module set up for node, so it doesn't break webpack apps
- 85e7478f: [Internal] Improved tracking of webhook registration GraphQL calls

## 7.3.0

### Minor Changes

- 52047d68: Add optional parameter to `billing.check` and `billing.request` to modify return value to be a more detailed object.
- 9b8ef033: Added Subscription cancel capabilities for App Billing. Fixes #771

  Usage:

  ```js
  const canceledSubscription = await shopify.billing.cancel({
    session,
    subscriptionId,
  });
  ```

  See [Billing Guide](docs/guides/billing.md) for more details.

### Patch Changes

- c700888a: Deprecated privateMetafieldNamespaces field in HTTP webhook configurations
- b6e9f83c: Add shop search param to default billing return URL for non-embedded apps
- 18671105: Return the performed operation for each handler when registering webhooks

## 7.2.0

### Minor Changes

- 57f31117: Add webhooks.validate method to support webhooks without callbacks
- 65eb416f: Export BillingCheckParams, BillingRequestParams and session.getJwtSessionId

## 7.1.0

### Minor Changes

- 1a64d96c: Added `returnUrl` as optional parameter to billing `request` function, improved `returnUrl` logic. See [documentation](docs/reference/billing/request.md#returnurl) of `returnUrl` parameter for more details.
- 89cca000: Discount functionality for App Billing. Fixes [#731](https://github.com/Shopify/shopify-api-js/issues/731)

### Patch Changes

- 8de3c783: Removed `setCrypto` function to simplify runtimes
- 2628a7fc: Add scopes validation for AuthScopes object and convert it to array. Fixes [#1208](https://github.com/Shopify/shopify-app-template-node/issues/1208), [1221](https://github.com/Shopify/shopify-app-template-node/issues/1221)
- d028ec0f: Replace `semver` with `compare-versions` lib to reduce dependency on nodejs builtin-libs
- 7dcecb65: [Custom store apps only] Add new `adminApiAccessToken` parameter to `config` for when `isCustomStoreApp` is `true`. If set, it will be used for API access. `apiSecretKey` should now be set to the custom store app's API secret key, which is used to validate the HMAC of webhook events received from Shopify for a custom store app. Fixes [#772](https://github.com/Shopify/shopify-api-js/issues/772), [#800](https://github.com/Shopify/shopify-api-js/issues/800)

  For apps that don't receive HTTP webhook events from Shopify, no change is required yet - `apiSecretKey` will be used for client authentication as the fallback option.

  Starting with the next major release
  - `adminApiAccessToken` will be mandatory for custom store apps and must be set to the Admin API access token
  - `apiSecretKey` will not be used for client authentication but must be set for HMAC validation of HTTP webhook events

  See [setting up a custom store app](docs/guides/custom-store-app.md) for more details.

- 450c9e7f: Add deprecation notice for removal of Node 14 support from next major release
- 9c095d12: Bumps [jose](https://github.com/panva/jose) from 4.13.1 to 4.14.1. See jose's [changelog](https://github.com/panva/jose/blob/main/CHANGELOG.md) for more details.
- f04f0f64: `apiKey` configuration parameter is no longer mandatory when `isCustomStoreApp` is `true`. Fixes [#782](https://github.com/Shopify/shopify-api-js/issues/782)
- 464fd4f2: Extend support for Event topic names
- e8966d50: Restoring REST resources for 2022-04, updates to certain resources for other API versions
- 8de6024f: [Fix] Forward original graphql error message to client
- f09417c4: Adds check for Google's Crawler in the authorization functions to prevent `CookieNotFound` error loops. Fixes [#686](https://github.com/Shopify/shopify-api-js/issues/686)
- cbffa2f6: Add trial days and replacement behavior to usage billing mutation. Fixes [#770](https://github.com/Shopify/shopify-api-js/issues/770)

## 7.0.0

### Major Changes

- 5a68e4a5: ⚠️ [Breaking] Return pagination info as part of .all() requests in REST resources, and remove the `[PREV|NEXT]_PAGE_INFO` static, thread unsafe attributes.
  Instead of returning a plain array of objects, it will now return an object containing that array, as well as the response headers and pagination info.

  This enables apps to use locally-scoped pagination info, which makes it possible to use pagination in a thread-safe way.

  You'll need to make 2 changes to use this version:
  1. Where you accessed resources from the response, you'll now access the `data` property.
  1. Where you accessed pagination data from the static variables, you'll now retrieve it from the response.

  ```ts
  const response = await shopify.rest.Product.all({/* ... */});

  // BEFORE
  const products: Product[] = response;
  const nextPageInfo = shopify.rest.Product.NEXT_PAGE_INFO;

  // AFTER
  const products: Product[] = response.data;
  const nextPageInfo = response.pageInfo?.nextPage;
  const responseHeaders = response.headers;
  ```

- fc2692f0: ⚠️ [Breaking] Removing deprecated code:
  - The `isPrivateApp` param from `shopifyApi()` was removed in favour of `isCustomStoreApp`.
  - The `isOnline` param from `shopify.auth.callback()` was removed, because it's now handled automatically.

- 8acc71da: Adding support for 2023-04 API version.

  ⚠️ [Breaking] Removing support for 2022-04 and 2022-07 API versions.

- 2096f9e4: The logger is now synchronous. This removes unnecessary `await`'s from functions that use the logger but functionally don't need to `await` anything else. `webhooks.addHandlers` is the main impacted public method (it was `async` only because of the logging mechanism).

  Apps that use the default logging methods (which send to `console`) will not be impacted by this change. Apps that implement their own loggers _may_ be impacted; async logging functions can still be used but they need to be handled as promises.

  ```ts
  // BEFORE
  const myLogFunction = async (severity, message) => {
    try {
      await MyService.log(severity, message);
      // After external call
    } catch {
      // Handle error
    }
  };

  // AFTER
  const myLogFunction = (severity, message) => {
    MyService.log(severity, message)
      .then(() => {
        // After external call
      })
      .catch(() => {
        // Handle error
      });
  };
  ```

### Patch Changes

- f06912d3: Bump jose from 4.11.2 to 4.13.1. See jose [changelog](https://github.com/panva/jose/blob/main/CHANGELOG.md) for details.
- 89847cac: Bump @shopify/network from 1.5.1 to 3.2.1. See [network changelog](https://github.com/Shopify/quilt/blob/main/packages/network/CHANGELOG.md) for details.
- 896ef0d8: Add response headers to `GraphqlQueryError`. Fixes #553
- 97449f9e: validateHmac will now check for a `hmac` or a `signature` query argument. Fixes #776

## [6.2.0] - 2023-02-15

- [Minor] Validate HMAC timestamp during OAuth [#671](https://github.com/Shopify/shopify-api-js/pull/671)
- [Patch] Improve logger call on different API versions [#664](https://github.com/Shopify/shopify-api-js/pull/664)
- [Patch] Prevent leakage of session object with REST resources [#690](https://github.com/Shopify/shopify-api-js/pull/690)
- [Patch] Improve typing of `PREV_PAGE_INFO` and `NEXT_PAGE_INFO` for REST resources [#701](https://github.com/Shopify/shopify-api-js/pull/701)
- [Minor] Change `isPrivateApp` configuration item to `isCustomStoreApp`, keep `isPrivateApp` but with a deprecation notice, add `shopify.session.customAppSession` method to create a session suitable for use with clients, REST resources in a store-specific custom app [#710](https://github.com/Shopify/shopify-api-js/pull/710)

## [6.1.0] - 2023-01-05

- [Minor] Allow api version overrides [#660](https://github.com/Shopify/shopify-api-js/pull/660)
- [Minor] Add support for 2023-01 API version [#659](https://github.com/Shopify/shopify-api-js/pull/659)
- [Patch] Force `/` path on session cookie [#658](https://github.com/Shopify/shopify-api-js/pull/658)
- [Patch] Don't ignore previous headers when beginning OAuth [#652](https://github.com/Shopify/shopify-api-js/pull/652)
- [Patch] Export missing client types from package [#648](https://github.com/Shopify/shopify-api-js/pull/648)
- [Patch] Add an info-level log of API library version and runtime environment string during initialization, to aid in troubleshooting [650](https://github.com/Shopify/shopify-api-js/pull/650)
- [Patch] Add new tracking SDK headers to Storefront API client [#649](https://github.com/Shopify/shopify-api-js/pull/649)

## [6.0.2] - 2022-12-08

- [Patch] Raise an `InvalidSession` if `Session.fromPropertyArray` receive an object that is not an array
- [Patch] Validate content of host parameter using sanitizeShop regex [#634](https://github.com/Shopify/shopify-api-js/pull/634)
- [Patch] Use the GraphQL format of webhook topics in the error message [#626](https://github.com/Shopify/shopify-api-js/pull/626)
- [Patch] Export deprecation notices for v5 main interface [#639](https://github.com/Shopify/shopify-api-js/pull/639)
- [Patch] Fixed an issue when parsing the response body in the AssignedFulfillmentOrder REST resource [#644](https://github.com/Shopify/shopify-api-js/pull/644)

## [6.0.1] - 2022-12-08

- [Patch] Auto-detect session type in auth callback, deprecate `isOnline` argument [#628](https://github.com/Shopify/shopify-api-js/pull/628)
- [Patch] Removed callback URL path check from webhook processing [#629](https://github.com/Shopify/shopify-api-js/pull/629)
- [Patch] Pass api version to webhook handlers [#630](https://github.com/Shopify/shopify-api-js/pull/630)

## [6.0.0] - 2022-12-06

- ⚠️ [Breaking] Major overhaul of `Shopify/shopify-api-node`, which is a complete breaking change across all surfaces of the library. See the [migration guide](./docs/migrating-to-v6.md) for instructions on how to update your app.

## [5.3.0] - 2022-12-05

- [Minor] Pass webhook id to handlers [#606](https://github.com/Shopify/shopify-api-js/pull/606)

## [5.2.0] - 2022-10-04

- Added support for the `2022-10` API version [#535](https://github.com/Shopify/shopify-api-js/pull/535)

## [5.1.0] - 2022-09-19

- Increased tolerance for expired JWT session tokens from 5s to 10s [#462](https://github.com/Shopify/shopify-api-js/pull/462)
- Add support for billing to the library [#449](https://github.com/Shopify/shopify-api-js/pull/449)
- Allow dynamically typing the body of REST and GraphQL request responses, so callers don't need to cast it [#447](https://github.com/Shopify/shopify-api-js/pull/447)
- Rather than create a temporary session in order to store a session id in a cookie for the OAuth transaction, we can store the `state` in the cookie instead, that can then be compared against the `state` provided by Shopify in the callback. [#438](https://github.com/Shopify/shopify-api-js/pull/438)

## [5.0.1] - 2022-08-03

- Make `sanitizeHost` validation more flexible [#446](https://github.com/Shopify/shopify-api-js/pull/446)

## [5.0.0] - 2022-07-28

- ⚠️ [Breaking] If a response from a GraphQL query contains an `errors` attribute, `GraphqlClient` will now throw a `GraphqlQueryError`. The caller can check the `error.response` attribute to see what was returned from the GraphQL API. [#431](https://github.com/Shopify/shopify-api-js/pull/431)
- ⚠️ [Breaking] Add utils functions to sanitize shops and hosts, and remove the `validateShop` utils function [#434](https://github.com/Shopify/shopify-api-js/pull/434)
- Allow passing in options for the Redis client used by the session storage strategy [#430](https://github.com/Shopify/shopify-api-js/pull/430)
- Fix User-Agent header sent in PUT / POST requests [#435](https://github.com/Shopify/shopify-api-js/pull/435)

## [4.2.0] - 2022-07-20

- Return a 401 instead of 403 when webhooks fail validation [#425](https://github.com/Shopify/shopify-api-js/pull/425)
- Add optional new methods `deleteSession` and `findSessionsByShop` to `SessionStorage`, with the corresponding implementations for the various session storage adapters [#418](https://github.com/Shopify/shopify-api-js/pull/418)
- Include subset of query body in API deprecation logs [#426](https://github.com/Shopify/shopify-api-js/pull/426)

## [4.1.0] - 2022-07-14

- Add new method to construct the host app URL [#419](https://github.com/Shopify/shopify-api-js/pull/419)

## [4.0.0] - 2022-07-04

- ⚠️ [Breaking] Add REST resources for July 2022 API version, add `LATEST_API_VERSION` constant, remove support and REST resources for July 2021 (`2021-07`) API version [#415](https://github.com/Shopify/shopify-api-js/pull/415)
- Add support for July 2022 API version [#409](https://github.com/Shopify/shopify-api-js/pull/409)

### Fixes

- Fix a bug where the PostgreSQL session storage always attempted to create the sessions table [#413](https://github.com/Shopify/shopify-api-js/pull/413)

## [3.1.3] - 2022-06-08

### Fixes

- Return instances of `Session` from session storages, not POJOs.

## [3.1.2] - 2022-06-07

### Added

- Store user id and expiration date of online tokens

### Fixes

- Properly parse a non-json HTTP response [#257](https://github.com/Shopify/shopify-api-js/issues/257)
- Don’t create a SQLite DB file if the SQLite storage is not used.

## [3.1.0] - 2022-05-16

### Added

- Support for specifying the URI scheme of the host [#385](https://github.com/Shopify/shopify-api-js/pull/385)
- Add optional `saving` parameter to `serialize` of `Base` class - default is `false` and will include read-only attributes in returned object; `true` used for `save` when committing via API to Shopify.

### Fixed

- Fixes [#363](https://github.com/Shopify/shopify-api-js/issues/363)
  - Webhooks `register` now checks for any attempt to register a GDPR topic (not done via API but by Partner Dashboard), provides an error message in response
  - For topics that don't exist, `register` checks the response from the initial API call for an `errors` field and returns accordingly

## [3.0.1] - 2022-04-11

### Added

- Allow REST resources to configure a deny list of attributes to be excluded when saving [#355](https://github.com/Shopify/shopify-api-js/pull/355)

## [3.0.0] - 2022-04-04

### Added

- ⚠️ [Breaking] Removing API version `2021-04` [#343](https://github.com/Shopify/shopify-api-js/pull/343)
- ⚠️ [Breaking] The `HttpResponseError` error and its flavours (all returned from HTTP requests) have been slightly altered:
  - They now take in a hash of values, and will always include the response code, body (as a string if the response is not JSON), and headers
  - All response fields are now contained within a `response` object, to make it easier to access them
- ⚠️ [Breaking] Update supported Admin API versions [#310](https://github.com/Shopify/shopify-api-js/pull/310)
- Allow full paths in REST requests [#301](https://github.com/Shopify/shopify-api-js/pull/301)

### Fixed

- ⚠️ [Breaking] Stop responding to the request in the GraphQL Proxy function, returning Shopify's response instead [#312](https://github.com/Shopify/shopify-api-js/pull/312)

  The examples below are in [express](https://expressjs.com/); you will now need to handle the response yourself.

  Before:

  ```js
  app.post('/graphql', async (req, res) => {
    await Shopify.Utils.graphqlProxy(req, res);
  });
  ```

  After:

  ```js
  app.post('/graphql', async (req, res) => {
    const response = await Shopify.Utils.graphqlProxy(req, res);
    res.status(200).send(response.body);
  });
  ```

## [2.1.0] - 2022-02-03

### Added

- Add support for January 2022 API version [#285](https://github.com/Shopify/shopify-api-js/pull/285)

## [2.0.0] - 2021-10-28

### Added

- Add a 5 second `clockTolerance` to fix `jwt not active` error [#227](https://github.com/Shopify/shopify-api-js/pull/227)
- ⚠️ [Breaking] Change default for OAuth.beginAuth to online sessions [#203](https://github.com/Shopify/shopify-api-js/pull/203)
  - see [oauth.md](./docs/guides/oauth.md) for updated docs
- ⚠️ [Breaking] Return and delete session in `validateAuthCallback` [#217](https://github.com/Shopify/shopify-api-js/pull/217)
  - see [oauth.md](./docs/guides/oauth.md) for updated usage
- ⚠️ [Breaking] Extract `addHandler` and `getHandler` methods for webhooks out of `register` [#205](https://github.com/Shopify/shopify-api-js/pull/205)
- ⚠️ [Breaking] Sessions no longer default to `false` for `isOnline` [#169](https://github.com/Shopify/shopify-api-js/pull/169)
- Required `Session` arguments must be passed to the constructor [#169](https://github.com/Shopify/shopify-api-js/pull/169)
- Allow `undefined` in `AuthScopes` [#169](https://github.com/Shopify/shopify-api-js/pull/169)

## [1.4.3] - 2021-10-22

### Fixed

- Fixed the HTTP client error messages to expand objects [#252](https://github.com/Shopify/shopify-api-js/pull/252)

## [1.4.2] - 2021-10-20

- Added `October21` to `ApiVersion` [#247](https://github.com/Shopify/shopify-api-js/pull/247)

## [1.4.1] - 2021-06-11

- Don't include extra params when calculating local hmac [#196](https://github.com/Shopify/shopify-api-js/pull/196)

## [1.4.0] - 2021-05-21

### Added

- Add support for registering Google Pub/Sub webhooks [#181](https://github.com/Shopify/shopify-api-js/pull/181)
- Added `July21` to `ApiVersion` [#181](https://github.com/Shopify/shopify-api-js/pull/181)

## [1.3.0] - 2021-05-12

### Added

- Added Storefront API client under `Shopify.Clients.Storefront`
- Add `isActive()` method to `Session` class to check if session is active, replace `Session` with `SessionInterface` when used as a type [#153](https://github.com/Shopify/shopify-api-js/pull/153)

## [1.2.1] - 2021-03-26

### Added

- Added `April21` to `ApiVersion` [#149](https://github.com/Shopify/shopify-api-js/pull/149)

## [1.2.0] - 2021-03-16

### Added

- Allow plain objects to be returned from the `loadCallback` on `CustomSessionStorage` [#126](https://github.com/Shopify/shopify-api-js/pull/126)
- Documentation and example code for `CustomSessionStorage` [#129](https://github.com/Shopify/shopify-api-js/pull/129)

### Fixed

- Throw a different error for a missing cookie upon OAuth return [#131](https://github.com/Shopify/shopify-api-js/pull/131)
- Improved documentation for GraphQL and Rest Clients. [#123](https://github.com/Shopify/shopify-api-js/pull/123)
- Made Docs directory more browseable in GitHub. [#136](https://github.com/Shopify/shopify-api-js/pull/136)
- Make sure `CustomSessionStorage` converts the `expires` field from a string to `Date`. [#132](https://github.com/Shopify/shopify-api-js/pull/132)
- Made `limit` optional for get-requests with query [#135](https://github.com/Shopify/shopify-api-js/pull/135)

## [1.1.0] - 2021-03-02

- Minor text/doc changes
- Added `2021-01` API version to enum. [#117](https://github.com/Shopify/shopify-api-js/pull/117)
- Allow retrieving offline sessions using `loadCurrentSession`. [#119](https://github.com/Shopify/shopify-api-js/pull/119)

## [1.0.0]

- Initial public release

## [0.5.0]

### Added

- Added `AuthScopes` value object to allow apps to easily check whether scopes have been updated. [#110](https://github.com/Shopify/shopify-api-js/pull/110)

### Fixed

- GraphQL Proxy attempts to parse the request body as JSON before passing it to the client. [#106](https://github.com/Shopify/shopify-api-js/pull/106)

## [0.4.0] - 2021-02-10

### Added

- Webhooks types are now exported outside the library [#91](https://github.com/Shopify/shopify-api-js/pull/91)
- Added support for private apps [#99](https://github.com/Shopify/shopify-api-js/pull/99)
- `USER_AGENT_PREFIX` added to Context, to add agent to all requests [#101](https://github.com/Shopify/shopify-api-js/pull/101)
- Add link to tutorial on how to rotate credentials if neccesary [#107](https://github.com/Shopify/shopify-api-js/pull/107)

### Fixed

- Export `withSession` utility method [#96](https://github.com/Shopify/shopify-api-js/pull/96)
- GraphQL Client appropriately handles queries with variables [#97](https://github.com/Shopify/shopify-api-js/pull/97)
- Use cryptographically random bytes to generate nonce [#98](https://github.com/Shopify/shopify-api-js/pull/98)
- Stop using `SameSite=none` cookies for OAuth, using `lax` instead [#100](https://github.com/Shopify/shopify-api-js/pull/100)

## [0.3.1] - 2021-02-03

### Fixed

- Fixed an issue when deleting the current session for embedded apps [#88](https://github.com/Shopify/shopify-api-js/pull/88)

## [0.3.0] - 2021-01-27

### Added

- Add `withSession` utility method [#83](https://github.com/Shopify/shopify-api-js/pull/83)

### Fixed

- Refactor library public interface [#87](https://github.com/Shopify/shopify-api-js/pull/87)
- Check if a webhook is registered before calling Shopify [#82](https://github.com/Shopify/shopify-api-js/pull/82)

## [0.2.2] - 2021-01-14

### Fixed

- Ensure that the OAuth session expiration matches the cookie expiration [#72](https://github.com/Shopify/shopify-api-js/pull/72) / [#73](https://github.com/Shopify/shopify-api-js/pull/73)

## [0.2.0] - 2021-01-13

- Preserve the OAuth cookie session for a few seconds so SPA can perform their initial load using it [#70](https://github.com/Shopify/shopify-api-js/pull/70)
- Session fetches now return `undefined` when a session is not available [#64](https://github.com/Shopify/shopify-api-js/pull/64)
- Add `deleteCurrentSession` utils method [#60](https://github.com/Shopify/shopify-api-js/pull/60)

## [0.1.0] - 2020-12-17

- Beta release

## [0.0.1] - 2020-12-17

- Test releasing scripts
- Start of Changelog
