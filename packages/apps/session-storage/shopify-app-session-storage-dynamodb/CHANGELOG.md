# @shopify/shopify-app-session-storage-dynamodb

## 8.0.9

## 8.0.8

## 8.0.7

## 8.0.6

## 8.0.5

## 8.0.4

## 8.0.3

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

- 9afd761: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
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

- a517206: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- 3362575: Updated `@aws-sdk/client-dynamodb` dependencies

## 6.0.0

### Patch Changes

- 81279d9: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- a31b314: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- d5ae946: Publish TypeScript source files to npm so "Go to Definition" in IDEs navigates to real source code instead of compiled `.d.ts` declaration files. Source maps already pointed to the correct paths — the source files just weren't included in the published packages.
- 57b8c0d: Fix refresh token storage by properly serializing Date objects to ISO strings.

  Previously, DynamoDB storage would fail when attempting to store sessions with `refreshTokenExpires` because DynamoDB cannot natively store JavaScript Date objects. This change explicitly converts `refreshTokenExpires` to an ISO string during serialization and back to a Date during deserialization, matching the existing pattern for the `expires` field.

  ## Changes
  - Add explicit `refreshTokenExpires` Date serialization to ISO string
  - Add explicit `refreshTokenExpires` deserialization from ISO string to Date
  - Enable refresh token tests in batteryOfTests suite

  ## Using Refresh Tokens

  To enable expiring offline access tokens:

  ```typescript
  import {shopifyApp} from '@shopify/shopify-app-react-router/server';
  import {DynamoDBSessionStorage} from '@shopify/shopify-app-session-storage-dynamodb';

  const shopify = shopifyApp({
    future: {
      expiringOfflineAccessTokens: true,
    },
    sessionStorage: new DynamoDBSessionStorage(),
    // ... other config
  });
  ```

  **Note**: No migration required. DynamoDB's flexible schema automatically handles the new optional fields. Existing sessions without refresh tokens continue to work.

- Updated dependencies [0d4a3f7]
- Updated dependencies [4c1789b]
- Updated dependencies [78c8968]
- Updated dependencies [d5ae946]
- Updated dependencies [0bb7837]
- Updated dependencies [1eb863d]
  - @shopify/shopify-api@13.0.0
  - @shopify/shopify-app-session-storage@5.0.0

## 5.0.7

### Patch Changes

- 67ed543: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 5.0.6

## 5.0.5

## 5.0.4

## 5.0.3

## 5.0.2

### Patch Changes

- 19553fc: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 5.0.1

### Patch Changes

- 0b83295: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 5.0.0

### Major Changes

- [dc41d09]: `@shopify/shopify-api` now requires Node >= v20.10.0.

  As `@shopify/shopify-api` is a peer dependency, this is a breaking change, though we expect real world impact to be minimal for most users.

  If you are using Node, make sure you are using Node version 20.10.0 or above

### Patch Changes

- cc76e2f: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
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

- bceb717: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- e298a0c: Fix issue with missing sourcemaps

## 4.0.18

### Patch Changes

- 4c8b710: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- dd02492: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- e0fb44b: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies
- 2d46d6b: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 4.0.17

### Patch Changes

- 981c948: Update directory path

## 4.0.16

## 4.0.15

### Patch Changes

- e3cee00: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 4.0.14

## 4.0.13

## 4.0.12

## 4.0.11

### Patch Changes

- 1475edf: Updated `@aws-sdk/util-dynamodb` dependencies
- 2021f34: Updated `@aws-sdk/client-dynamodb` dependencies
- 6fd94f1: Updated `@aws-sdk/client-dynamodb`, ` @aws-sdk/util-dynamodb` dependencies

## 4.0.10

### Patch Changes

- 3e88e3f: Updated `@aws-sdk/client-dynamodb` dependencies
- d0196a7: Updated `@aws-sdk/util-dynamodb` dependencies

## 4.0.9

### Patch Changes

- dd2c3f2: Updated `@aws-sdk/client-dynamodb` dependencies
- ef41685: Updated `@aws-sdk/util-dynamodb` dependencies

## 4.0.8

### Patch Changes

- 97c895a: Updated `@aws-sdk/util-dynamodb` dependencies
- 649a865: Updated `@aws-sdk/util-dynamodb` dependencies

## 4.0.7

## 4.0.6

### Patch Changes

- 1a0e2b3: Updated `@aws-sdk/client-dynamodb` dependencies

## 4.0.5

## 4.0.4

### Patch Changes

- 668f1b1: Updated `@aws-sdk/client-dynamodb` dependencies
- c220bdb: Updated `@aws-sdk/util-dynamodb` dependencies

## 4.0.3

## 4.0.2

## 4.0.1

## 4.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- 36e3c62: Add support for Node 22.

### Patch Changes

- bebee38: Bump @aws-sdk/client-dynamodb from 3.533.0 to 3.577.0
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

- 2edeac6: Updated dependency on `@aws-sdk/util-dynamodb`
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

- 6dc0da8: Bumps @aws-sdk/client-dynamodb from 3.511.0 to 3.533.0.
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

- 2b54692: Update @aws-sdk/client-dynamodb from 3.470.0 to 3.504.0.
- e2a8fd8: Updated the `@aws-sdk/util-dynamodb` dependency to v3.499.0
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

## 1.0.8

### Patch Changes

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage@1.1.10

## 1.0.7

### Patch Changes

- 5b862fe: Upgraded shopify-api dependency to 7.6.0
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage@1.1.9

## 1.0.6

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage@1.1.8

## 1.0.5

### Patch Changes

- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage@1.1.7

## 1.0.4

### Patch Changes

- 32296d7: Update @shopify/shopify-api dependency to 7.5.0
- Updated dependencies [32296d7]
  - @shopify/shopify-app-session-storage@1.1.6

## 1.0.3

### Patch Changes

- 93e9126: Updating @shopify/shopify-api dependency
- Updated dependencies [93e9126]
  - @shopify/shopify-app-session-storage@1.1.5

## 1.0.2

### Patch Changes

- b3453ff: Bumping @shopify/shopify-api dependency to latest version
- Updated dependencies [b3453ff]
  - @shopify/shopify-app-session-storage@1.1.4

## 1.0.1

### Patch Changes

- 1d260ea: Bumps [@aws-sdk/util-dynamodb](https://github.com/aws/aws-sdk-js-v3/tree/HEAD/packages/util-dynamodb) from 3.294.0 to 3.332.0.
- 5e6cf36: Bumps [@aws-sdk/client-dynamodb](https://github.com/aws/aws-sdk-js-v3/tree/HEAD/clients/client-dynamodb) from 3.294.0 to 3.332.0.
  - See `@aws-sdk`'s [release notes](https://github.com/aws/aws-sdk-js-v3/releases) for more details.

## 1.0.0

### Major Changes

- 3d92b70: Implementation of @shopify/shopify-app-session-storage-dynamodb for AWS DynamoDB
