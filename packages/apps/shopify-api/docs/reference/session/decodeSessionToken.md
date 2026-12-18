# shopify.session.decodeSessionToken

This method verifies a session token (JWT) and returns its payload.

It checks the token's signature, its expiry (`exp`) and start time (`nbf`), and its audience (`aud`). It doesn't check who issued the token (`iss`) or which shop it's for (`dest`).

> **Warning**: A valid payload doesn't prove that the token came from the Shopify admin. Checkout and customer account extensions send session tokens signed with the same app secret, and this method accepts those too. On a route that serves the Shopify admin, [check that the shop's admin issued the token](#check-that-the-shopify-admin-issued-the-token) before you use `dest` or `sub` to load a session or act for a shop. If you only need the session ID, use [`shopify.session.getCurrentId`](./getCurrentId.md), which has made this check since version 15.1.4.

## Example

```ts
app.get('/fetch-some-data', async (req, res) => {
  const authorizationHeader = req.header('Authorization');
  const token = authorizationHeader.replace('Bearer ', '');
  const payload = await shopify.session.decodeSessionToken(token);

  // This route serves the Shopify admin, so only accept tokens that the shop's admin issued.
  // getAdminTokenShop() is defined in the next section.
  const shop = getAdminTokenShop(payload);
  if (!shop) {
    res.status(401).send('Unauthorized');
    return;
  }

  // Use the payload data for `shop`
});
```

## Check that the Shopify admin issued the token

In a session token from the Shopify admin, `dest` is the shop's `https` origin and `iss` is that origin followed by `/admin`. For example, `dest` is `https://example.myshopify.com` and `iss` is `https://example.myshopify.com/admin`.

This package doesn't export a helper for this check, so add one to your app:

```ts
import {JwtPayload} from '@shopify/shopify-api';

// Returns the shop's hostname if the shop's admin issued the token, or undefined for any other token.
function getAdminTokenShop(payload: JwtPayload): string | undefined {
  const {dest, iss} = payload;

  if (
    typeof dest !== 'string' ||
    typeof iss !== 'string' ||
    !URL.canParse(dest)
  ) {
    return undefined;
  }

  const destination = new URL(dest);
  const destIsShopOrigin =
    destination.protocol === 'https:' &&
    (dest === destination.origin || dest === `${destination.origin}/`);
  const issIsShopAdmin =
    iss === `${destination.origin}/admin` ||
    iss === `${destination.host}/admin`;

  return destIsShopOrigin && issIsShopAdmin ? destination.hostname : undefined;
}
```

## Parameters

### token

`string` | :exclamation: required

The token to parse.

### options

`Object`

An object that allows the following fields:

#### checkAudience

`boolean` | Defaults to `true`

Whether the method should check the `aud` field in the decoded payload.
This should always be set to `true` if the token is coming from the Shopify Admin.

## Return

`Promise<JwtPayload>`

The parsed JWT payload, matching the payload contained in [session tokens](https://shopify.dev/docs/apps/auth/oauth/session-tokens#payload).

[Back to shopify.session](./README.md)
