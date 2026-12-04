import {createSecretKey} from 'crypto';

import request from 'supertest';
import express from 'express';
import {Session} from '@shopify/shopify-api';
import {SignJWT} from 'jose';

import {shopifyApp, ShopifyApp} from '../../index';
import {
  mockShopifyResponse,
  testConfig,
  TEST_SHOP,
} from '../../__tests__/test-helper';

// A Checkout UI extension session token is signed with the app secret and has
// the app's client ID as its audience, but it is not an Admin token: it has a
// checkout issuer and a bare shop domain as its destination.
const checkoutClaims = {
  iss: `https://${TEST_SHOP}/checkouts`,
  dest: TEST_SHOP,
};

async function signToken(shopify: ShopifyApp, claims: Record<string, any>) {
  return new SignJWT({aud: shopify.api.config.apiKey, ...claims})
    .setProtectedHeader({alg: 'HS256'})
    .setExpirationTime('1h')
    .sign(createSecretKey(Buffer.from(shopify.api.config.apiSecretKey)));
}

async function setUp(future: Record<string, any> = {}) {
  const shopify = shopifyApp({...testConfig, future} as any);
  shopify.api.config.isEmbeddedApp = true;

  await shopify.config.sessionStorage.storeSession(
    new Session({
      id: `offline_${TEST_SHOP}`,
      shop: TEST_SHOP,
      state: 'state',
      isOnline: false,
      scope: shopify.api.config.scopes?.toString(),
      accessToken: 'offline-admin-access-token',
    }),
  );

  // Shopify accepts the stored offline token when the middleware checks it.
  mockShopifyResponse({data: {shop: {name: TEST_SHOP}}});

  const handler = jest.fn((_req, res) => res.json({ok: true}));
  const app = express();
  app.use('/api', shopify.validateAuthenticatedSession());
  app.get('/api/products', handler);

  return {shopify, app, handler};
}

describe.each([
  ['auth code flow', {}],
  ['token exchange', {tokenExchange: true}],
])('validateAuthenticatedSession (%s)', (_name, future) => {
  it.each([
    ['checkout token', checkoutClaims],
    [
      'checkout issuer with absolute destination',
      {...checkoutClaims, dest: `https://${TEST_SHOP}`},
    ],
    [
      'issuer for a different shop',
      {
        iss: 'https://other-shop.myshopify.io/admin',
        dest: `https://${TEST_SHOP}`,
      },
    ],
  ])('rejects a %s without loading the offline session', async (_c, claims) => {
    const {shopify, app, handler} = await setUp(future);
    const loadSession = jest.spyOn(
      shopify.config.sessionStorage,
      'loadSession',
    );
    const token = await signToken(shopify, claims);

    const response = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(handler).not.toHaveBeenCalled();
    expect(loadSession).not.toHaveBeenCalled();
  });

  it('accepts an admin token', async () => {
    const {shopify, app, handler} = await setUp(future);
    const token = await signToken(shopify, {
      iss: `https://${TEST_SHOP}/admin`,
      dest: `https://${TEST_SHOP}`,
      sub: '42',
    });

    await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(handler).toHaveBeenCalled();
  });
});
