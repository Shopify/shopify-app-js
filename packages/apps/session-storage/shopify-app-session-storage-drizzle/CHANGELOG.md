# @shopify/shopify-app-session-storage-drizzle

## 6.0.9

## 6.0.8

## 6.0.7

## 6.0.6

## 6.0.5

## 6.0.4

## 6.0.3

### Patch Changes

- 4893aae: Updated `@parcel/watcher`, ` isbot`, ` lossless-json`, ` mongodb`, ` mysql2`, ` pg`, ` pg-connection-string` dependencies

  Update `mongodb` to ^7.8.0 to fix CVE-2026-119179 and SRV host-name validation. MongoDB server 4.4 or newer is required. The driver no longer applies `timeoutMS` or `timeoutMode`; use per-stage timeouts instead.

## 6.0.2

## 6.0.1

## 6.0.0

### Patch Changes

- Updated dependencies [d641a62]
  - @shopify/shopify-api@15.0.0
  - @shopify/shopify-app-session-storage@7.0.0

## 5.0.1

## 5.0.0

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

## 4.0.1

### Patch Changes

- 85e7f8e: Updated `pg`, ` @types/pg` dependencies
- f362cca: Updated `mysql2` dependencies
- f86b725: Updated `graphql`, ` mysql2`, ` pg`, ` mongodb`, ` pg-connection-string`, ` redis` dependencies
- 5958766: Widen `drizzle-orm` peer dependency to include `^0.45.0`, fixing `ERESOLVE` errors for users on drizzle-orm 0.45.x

## 4.0.0

### Major Changes

- 479241b: Store refresh tokens and their expiry in Drizzle session storage; requires adding new columns to the session table.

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

## 3.0.5

## 3.0.4

### Patch Changes

- f5a3027: Updated `mysql2` dependencies

## 3.0.3

## 3.0.2

## 3.0.1

## 3.0.0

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

## 2.1.2

## 2.1.1

### Patch Changes

- bbf553e: Updated `mysql2` dependencies
- e298a0c: Fix issue with missing sourcemaps

## 2.1.0

### Minor Changes

- 29ca331: Update drizzle-orm peer dependency

### Patch Changes

- e13f8f2: Updated `mysql2` dependencies

## 2.0.17

### Patch Changes

- 981c948: Update directory path

## 2.0.16

## 2.0.15

### Patch Changes

- 4455445: Updated `mysql2` dependencies
- 9a025e7: Updated `pg` dependencies

## 2.0.14

## 2.0.13

## 2.0.12

## 2.0.11

### Patch Changes

- e7d9103: Updated `mysql2` dependencies

## 2.0.10

### Patch Changes

- 8fbff4d: Updated `mysql2` dependencies

## 2.0.9

### Patch Changes

- 6910d3d: Updated `tslib` dependencies
- 71b6144: Updated `mysql2` dependencies

## 2.0.8

### Patch Changes

- bad62cc: Updated `tslib` dependencies

## 2.0.7

### Patch Changes

- d2e3201: Updated `mysql2` dependencies

## 2.0.6

## 2.0.5

## 2.0.4

## 2.0.3

## 2.0.2

### Patch Changes

- 1de1f15: bump jose from 5.4.0 to 5.4.1

## 2.0.1

### Patch Changes

- 1bb1034: Updated `mysql2` to v3.10.0

## 2.0.0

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

## 1.1.2

### Patch Changes

- a8d4b3e: Updated @shopify/shopify-api dependency to also allow v10+ since there were no breaking changes affecting this package.

## 1.1.1

### Patch Changes

- Updated dependencies [16f52ee]
- Updated dependencies [8c97e8a]
  - @shopify/shopify-api@9.7.2
  - @shopify/shopify-app-session-storage@2.1.4

## 1.1.0

### Minor Changes

- 6de94d5: Updates drizzle-orm to version 0.30 for improved postgres timestamp handling

### Patch Changes

- 4aa4b59: Bump shopify-api to v9.6.0
- 883fe7b: Bumps @shopify/shopify-api to v9.6.2
- 753d406: Update @shopify/shopify-api to v9.7.1
- Updated dependencies [4aa4b59]
- Updated dependencies [883fe7b]
- Updated dependencies [753d406]
  - @shopify/shopify-app-session-storage@2.1.3

## 1.0.0

### Major Changes

- 4053132: Initial release of @shopify/shopify-app-session-storage-drizzle

This package implements the `SessionStorage` interface that works with an instance of [Drizzle](https://orm.drizzle.team).

Refer to the [README](./README.md) for more information.

### Patch Changes

- 3938adc: Update shopify-api-js to v9.5
- c6c975f: Update @shopify/shopify-api to 9.5.1
- Updated dependencies [3938adc]
- Updated dependencies [c6c975f]
  - @shopify/shopify-app-session-storage@2.1.2

## 1.0.0

### Major Changes

- Initial release of @shopify/shopify-app-session-storage-drizzle
