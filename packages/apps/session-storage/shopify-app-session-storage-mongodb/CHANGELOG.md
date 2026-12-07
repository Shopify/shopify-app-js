# @shopify/shopify-app-session-storage-mongodb

## 9.1.0

### Minor Changes

- e8e4bc0: Require Node.js `^22.20.0 || >=24.5.0` (OpenSSL 3.5+) so apps can negotiate post-quantum TLS key exchange (`X25519MLKEM768`).

## 9.0.2

## 9.0.1

## 9.0.0

### Major Changes

- b56dd8c: Require TLS for the MongoDB connection in production.

  ## Who is affected
  - Apps where `NODE_ENV` is `production` and the URL does not use `mongodb+srv://`, `tls=true` or `ssl=true`. `MongoDBSessionStorage` now throws when you create it.
  - Apps where `NODE_ENV` is `production` and the URL sets `tlsInsecure`, `tlsAllowInvalidCertificates` or `tlsAllowInvalidHostnames`. These now throw too.
  - Apps that use `withCredentials`. The URL it builds now has `tls=true` in every environment, so a server without TLS refuses the connection.

  ## What to change
  - Add `tls=true` to the URL, or use a `mongodb+srv://` URL. Remove the options that turn off certificate checks.
  - To keep connecting without TLS to a server on a network you trust, pass `{allowInsecureConnection: true}`. With `withCredentials`, this option also leaves `tls=true` out of the URL.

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

### Major Changes

- 9fec7af: Require Node.js 22 or later. Node.js 20 is no longer supported. Upgrade your runtime to Node.js 22 or newer before updating.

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

- d86658d: Updated `mongodb` dependencies
- d31b40f: Updated `mongodb` dependencies
- f86b725: Updated `graphql`, ` mysql2`, ` pg`, ` mongodb`, ` pg-connection-string`, ` redis` dependencies

## 6.0.0

### Major Changes

- 1a45cbe: Updated `mongodb` from v6 to v7

### Patch Changes

- ef069f1: Document refresh token support in README. MongoDB storage already supports refresh tokens through its flexible schema. No code changes or migrations required.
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

### Patch Changes

- dde2bf8: Updated `mongodb` dependencies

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

- c3a3a43: Updated `mongodb` dependencies
- e298a0c: Fix issue with missing sourcemaps

## 4.0.18

### Patch Changes

- ce4b699: Updated `mongodb` dependencies

## 4.0.17

### Patch Changes

- 981c948: Update directory path

## 4.0.16

## 4.0.15

### Patch Changes

- a897d60: Updated `mongodb` dependencies

## 4.0.14

## 4.0.13

### Patch Changes

- 68b96a1: Updated `mongodb` dependencies

## 4.0.12

## 4.0.11

## 4.0.10

### Patch Changes

- d982db5: Updated `mongodb` dependencies

## 4.0.9

## 4.0.8

### Patch Changes

- 0b76364: Updated `mongodb` dependencies
- 401c562: Updated `mongodb` dependencies

## 4.0.7

## 4.0.6

## 4.0.5

## 4.0.4

## 4.0.3

## 4.0.2

## 4.0.1

### Patch Changes

- 9d531eb: Updated `mongodb` to v6.7.0

## 4.0.0

### Major Changes

- 6970109: Drop support for Node 16. This package is compatible with Node version >=18.2.0.

### Minor Changes

- 36e3c62: Add support for Node 22.

### Patch Changes

- e38bbca: Bump mongodb from 6.5.0 to 6.6.2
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

## 1.0.15

### Patch Changes

- 616388d: Updating dependency on @shopify/shopify-api to 7.7.0
- Updated dependencies [616388d]
  - @shopify/shopify-app-session-storage@1.1.10

## 1.0.14

### Patch Changes

- 5b862fe: Upgraded shopify-api dependency to 7.6.0
- Updated dependencies [5b862fe]
  - @shopify/shopify-app-session-storage@1.1.9

## 1.0.13

### Patch Changes

- 346b623: Updating dependency on @shopify/shopify-api
- Updated dependencies [346b623]
  - @shopify/shopify-app-session-storage@1.1.8

## 1.0.12

### Patch Changes

- 13b9048: Updating @shopify/shopify-api dependency to the latest version
- Updated dependencies [13b9048]
  - @shopify/shopify-app-session-storage@1.1.7

## 1.0.11

### Patch Changes

- 32296d7: Update @shopify/shopify-api dependency to 7.5.0
- Updated dependencies [32296d7]
  - @shopify/shopify-app-session-storage@1.1.6

## 1.0.10

### Patch Changes

- 93e9126: Updating @shopify/shopify-api dependency
- Updated dependencies [93e9126]
  - @shopify/shopify-app-session-storage@1.1.5

## 1.0.9

### Patch Changes

- b3453ff: Bumping @shopify/shopify-api dependency to latest version
- Updated dependencies [b3453ff]
  - @shopify/shopify-app-session-storage@1.1.4

## 1.0.8

### Patch Changes

- d2ef10f: Bumps [mongodb](https://github.com/mongodb/node-mongodb-native) from 5.4.0 to 5.5.0. See mongodb's [changelog](https://github.com/mongodb/node-mongodb-native/blob/main/HISTORY.md) for more details.

## 1.0.7

### Patch Changes

- 7afa957: Bumps [mongodb](https://github.com/mongodb/node-mongodb-native) from 5.2.0 to 5.3.0. See mongodb's [changelog](https://github.com/mongodb/node-mongodb-native/blob/main/HISTORY.md) for more details.
- 9166b94: Bumps [mongodb](https://github.com/mongodb/node-mongodb-native) from 5.2.0 to 5.4.0. See mongodb's [changelog](https://github.com/mongodb/node-mongodb-native/blob/main/HISTORY.md) for more details.
- e1d4f4f: Add @shopify/shopify-api as a peerDependencies entry for each session-storage package, to avoid API library conflicts (e.g., scopesArray.map error). Should help avoid issues like #93
- 1d007e8: Bumps [@shopify/shopify-api](../../shopify-api) from 7.0.0 to 7.1.0. See `@shopify/shopify-api`'s [changelog](../../shopify-api/CHANGELOG.md) for more details.
- Updated dependencies [e1d4f4f]
- Updated dependencies [1d007e8]
  - @shopify/shopify-app-session-storage@1.1.3

## 1.0.6

### Patch Changes

- e4f3415: Bump @shopify/shopify-api from 6.2.0 to 7.0.0. See [changelog](../../shopify-api/CHANGELOG.md) for details.
- 7bdb422: Bumps mongodb from 5.1.0 to 5.2.0. See mongodb [changelog](https://github.com/mongodb/node-mongodb-native/blob/main/HISTORY.md) for details.
- e571c35: Bump mongodb from 5.0.1 to 5.1.0. See mongodb [changelog](https://github.com/mongodb/node-mongodb-native/blob/main/HISTORY.md) for details.
- Updated dependencies [e4f3415]
  - @shopify/shopify-app-session-storage@1.1.2

## 1.0.5

### Patch Changes

- Updated dependencies [97346b3]
  - @shopify/shopify-app-session-storage@1.1.1

## 1.0.4

### Patch Changes

- 8b0fa18: Bump mongodb to 5.0.1

## 1.0.3

### Patch Changes

- 8a4be18: Bump to Mongodb 5.0.0
- b699a5b: Bump mongodb to 4.13.0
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

- Initial public release of @shopify/shopify-app-session-storage-mongodb
