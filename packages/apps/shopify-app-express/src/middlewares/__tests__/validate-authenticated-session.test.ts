import {createSecretKey} from 'crypto';

import request from 'supertest';
import express, {Express} from 'express';
import {ApiVersion, Session} from '@shopify/shopify-api';
import {SignJWT} from 'jose';

import {
  createSignedCookieHeader,
  mockShopifyResponse,
  mockShopifyResponses,
  shopify,
  SHOPIFY_HOST,
} from '../../__tests__/test-helper';

describe('validateAuthenticatedSession', () => {
  let app: Express;
  let session: Session;
  const shop = 'my-shop.myshopify.io';
  const sessionId = `offline_${shop}`;

  describe('for embedded apps', () => {
    let validJWT: any;

    beforeEach(async () => {
      shopify.config.auth.path = '/api/auth';
      shopify.config.auth.callbackPath = '/api/auth/callback';
      shopify.api.config.isEmbeddedApp = true;

      app = express();
      app.use('/test', shopify.validateAuthenticatedSession());
      app.get('/test/shop', async (req, res) => {
        res.json({data: {shop: {name: req.query.shop}}});
      });

      validJWT = await new SignJWT({
        dummy: 'data',
        aud: shopify.api.config.apiKey,
        iss: `https://${shop}/admin`,
        dest: `https://${shop}`,
      })
        .setProtectedHeader({alg: 'HS256'})
        .sign(createSecretKey(Buffer.from(shopify.api.config.apiSecretKey)));
      const scopes = shopify.api.config.scopes
        ? shopify.api.config.scopes.toString()
        : '';

      session = new Session({
        id: sessionId,
        shop,
        state: '123-this-is-a-state',
        isOnline: shopify.config.useOnlineTokens,
        scope: scopes,
        expires: undefined,
        accessToken: 'totally-real-access-token',
      });
      shopify.config.sessionStorage.storeSession(session);
    });

    it('active and valid session does not redirect', async () => {
      mockShopifyResponse({data: {shop: {name: shop}}});

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set('Authorization', `Bearer ${validJWT}`)
        .expect(200);

      expect(response.body).toEqual({
        data: {
          shop: {
            name: shop,
          },
        },
      });
    });

    it('inactive session with auth header returns 403 with correct headers', async () => {
      session.expires = new Date('2020-12-31T00:00:00');

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`/api/auth?shop=my-shop.myshopify.io`);
    });

    it('no session, with auth header returns 403 with correct headers', async () => {
      jest
        .spyOn(shopify.api.session, 'getCurrentId')
        .mockResolvedValueOnce(undefined);

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`/api/auth?shop=my-shop.myshopify.io`);
    });

    it('no session, no shop param, with auth header, returns 403 with correct headers', async () => {
      jest
        .spyOn(shopify.api.session, 'getCurrentId')
        .mockResolvedValueOnce(undefined);

      const response = await request(app)
        .get('/test/shop')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`/api/auth?shop=my-shop.myshopify.io`);
    });

    it('no session, without auth header redirects to auth', async () => {
      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .expect(302);

      expect(response.header.location).toBe(
        `/api/auth?shop=my-shop.myshopify.io`,
      );
    });

    it('redirect to exit iFrame if different shop, embedded param set to 1', async () => {
      const encodedHost = Buffer.from(SHOPIFY_HOST, 'utf-8').toString('base64');
      const response = await request(app)
        .get(
          `/test/shop?shop=other-shop.myshopify.io&host=${encodedHost}&embedded=1`,
        )
        .expect(302);

      const location = new URL(response.header.location, 'https://example.com');
      const locationParams = location.searchParams;

      expect(location.pathname).toBe(shopify.config.exitIframePath);
      expect(locationParams.get('shop')).toBe('other-shop.myshopify.io');
      expect(locationParams.get('host')).toBe(encodedHost);
      expect(locationParams.get('redirectUri')).toEqual(
        expect.stringMatching(shopify.config.auth.path),
      );
    });

    it('redirects to auth if different shop, no embedded param', async () => {
      const response = await request(app)
        .get('/test/shop?shop=other-shop.myshopify.io')
        .set('Authorization', `Bearer ${validJWT}`)
        .expect(302);

      const expectedRedirectUriStart = new URL(
        shopify.config.auth.callbackPath,
        `${shopify.api.config.hostScheme}://${shopify.api.config.hostName}`,
      );
      const location = new URL(response.header.location);
      const locationParams = location.searchParams;
      const scopes = shopify.api.config.scopes
        ? shopify.api.config.scopes.toString()
        : '';

      expect(location.hostname).toBe('other-shop.myshopify.io');
      expect(location.pathname).toBe('/admin/oauth/authorize');
      expect(locationParams.get('client_id')).toBe(shopify.api.config.apiKey);
      expect(locationParams.get('scope')).toBe(scopes);
      expect(locationParams.get('redirect_uri')).toEqual(
        expect.stringMatching(expectedRedirectUriStart.href),
      );
    });

    it('session found, shops match, scopes differ, with auth header', async () => {
      session.scope = 'read_products,read_draft_orders';

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`/api/auth?shop=my-shop.myshopify.io`);
    });

    it('returns a 401 if the session token is invalid', async () => {
      const invalidJWT = await new SignJWT({
        dummy: 'data',
        aud: shopify.api.config.apiKey,
        dest: `https://${shop}`,
      })
        .setProtectedHeader({alg: 'HS256'})
        .sign(createSecretKey(Buffer.from('different-secret-key')));

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${invalidJWT}`})
        .expect(401);

      expect((response.error as any).text).toMatch(
        'Failed to parse session token',
      );
      expect((response.error as any).text).not.toContain(invalidJWT);
    });

    it('returns a 500 if the storage throws an error', async () => {
      jest
        .spyOn(shopify.config.sessionStorage, 'loadSession')
        .mockRejectedValueOnce(new Error('Storage error'));

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(500);

      expect((response.error as any).text).toBe('Storage error');
    });

    it('redirects to auth if Shopify returns a 503 during token validation', async () => {
      mockShopifyResponse({errors: 'Service Unavailable'}, {status: 503});

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set({Authorization: `Bearer ${validJWT}`})
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`/api/auth?shop=my-shop.myshopify.io`);
    });

    describe('with expiring offline access tokens', () => {
      const scopes = 'testScope';

      beforeEach(async () => {
        shopify.config.future = {expiringOfflineAccessTokens: true};
        session.scope = scopes;
        session.expires = new Date(Date.now() + 60 * 1000);
        session.refreshToken = 'a-refresh-token';
        await shopify.config.sessionStorage.storeSession(session);
      });

      it('refreshes the offline token before use and stores the new session', async () => {
        mockShopifyResponses(
          [
            {
              access_token: 'new-access-token',
              scope: scopes,
              expires_in: 3600,
              refresh_token: 'new-refresh-token',
              refresh_token_expires_in: 86400,
            },
          ],
          [{data: {shop: {name: shop}}}],
        );

        await request(app)
          .get('/test/shop?shop=my-shop.myshopify.io')
          .set('Authorization', `Bearer ${validJWT}`)
          .expect(200);

        const stored =
          await shopify.config.sessionStorage.loadSession(sessionId);
        expect(stored?.accessToken).toBe('new-access-token');
        expect(stored?.refreshToken).toBe('new-refresh-token');
      });

      it('logs and continues when the refresh fails', async () => {
        const loggerSpy = jest.spyOn(shopify.config.logger, 'error');

        mockShopifyResponses(
          [{error: 'invalid_grant'}, {status: 400}],
          [{data: {shop: {name: shop}}}],
        );

        await request(app)
          .get('/test/shop?shop=my-shop.myshopify.io')
          .set('Authorization', `Bearer ${validJWT}`)
          .expect(200);

        expect(loggerSpy).toHaveBeenCalledWith(
          expect.stringContaining('Failed to refresh offline access token'),
          expect.objectContaining({shop}),
        );
      });
    });
  });

  describe('for non-embedded apps', () => {
    let validCookies: string[];

    beforeEach(async () => {
      shopify.api.config.isEmbeddedApp = false;

      app = express();
      app.use('/test', shopify.validateAuthenticatedSession());
      app.get('/test/shop', async (req, res) => {
        res.json({data: {shop: {name: req.query.shop}}});
      });

      validCookies = await createSignedCookieHeader(
        shopify.api.config.apiSecretKey,
        'shopify_app_session',
        sessionId,
      );
      const scopes = shopify.api.config.scopes
        ? shopify.api.config.scopes.toString()
        : '';

      session = new Session({
        id: sessionId,
        shop: 'my-shop.myshopify.io',
        state: '123-this-is-a-state',
        isOnline: shopify.config.useOnlineTokens,
        scope: scopes,
        expires: undefined,
        accessToken: 'totally-real-access-token',
      });
      shopify.config.sessionStorage.storeSession(session);
    });

    it('finds a session with the right cookie', async () => {
      mockShopifyResponse({
        data: {},
        extensions: {},
      });

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set('Cookie', validCookies)
        .expect(200);

      expect({
        method: 'POST',
        url: `https://my-shop.myshopify.io/admin/api/${ApiVersion.July26}/graphql.json`,
      }).toMatchMadeHttpRequest();

      expect(response.body).toEqual({
        data: {
          shop: {
            name: 'my-shop.myshopify.io',
          },
        },
      });
    });

    it('fails to find a session if there is no signature', async () => {
      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set('Cookie', [validCookies[0]])
        .expect(302);

      expect(response.header.location).toBe(`/auth?shop=my-shop.myshopify.io`);
    });

    it('returns a 403 with the authentication header in XHR requests', async () => {
      session.expires = new Date('2020-12-31T00:00:00');

      const response = await request(app)
        .get('/test/shop?shop=my-shop.myshopify.io')
        .set('Cookie', validCookies)
        .set('X-Requested-With', 'XMLHttpRequest')
        .expect(403);

      expect(
        response.headers['x-shopify-api-request-failure-reauthorize'],
      ).toBe('1');
      expect(
        response.headers['x-shopify-api-request-failure-reauthorize-url'],
      ).toBe(`${shopify.config.auth.path}?shop=my-shop.myshopify.io`);
    });
  });
});
