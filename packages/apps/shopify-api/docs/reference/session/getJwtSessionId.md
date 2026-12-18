# shopify.session.getJwtSessionId

Builds the session ID for the given shop and user. Use this for getting online tokens.

It's likely you will use this with a session token, which your server received from an authorization header. Only build a session ID from a token that the shop's admin issued. See [Check that the Shopify admin issued the token](./decodeSessionToken.md#check-that-the-shopify-admin-issued-the-token).

## Example

```ts
async function getOnlineSessionId(request: Request) {
  const token = request.headers.get('authorization').replace('Bearer ', '');
  const jwt = await api.session.decodeSessionToken(token);

  // Checkout and customer account extensions also send valid session tokens.
  // getAdminTokenShop() is defined in the decodeSessionToken reference.
  const shop = getAdminTokenShop(jwt);
  if (!shop) {
    throw new Error('Session token was not issued by the Shopify admin');
  }

  const userId = jwt.sub;
  const sessionId = api.session.getJwtSessionId(shop, userId);

  return sessionId;
}
```

## Parameters

### shop

`string` | :exclamation: required

The shop you want to get a session for

### userId

`string` | :exclamation: required

The user ID you want to get a session for.

## Return

`Promise<string>`

The session ID for an online token. You can use this to load a session from a storage adaptor. For example:

```
async function getOnlineSession(request: Request) {
  const sessionStorage = new PrismaSessionStorage(prisma)
  const sessionId = await getOnlineSessionId(request)
  const session = await sessionStorage.loadSession(sessionId);

  return session
}
```

[Back to shopify.session](./README.md)
