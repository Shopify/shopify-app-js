import crypto from 'crypto';

import {Session} from '@shopify/shopify-api';
import {MemorySessionStorage} from '@shopify/shopify-app-session-storage-memory';
import {SessionStorage} from '@shopify/shopify-app-session-storage';

import {shopifyApp} from '../../..';
import {
  API_KEY,
  API_SECRET_KEY,
  APP_URL,
  TEST_SHOP,
  expectAdminApiClient,
  expectTokenRefresh,
  getHmac,
  getThrownResponse,
  mockExternalRequest,
  setUpValidSession,
  testConfig,
} from '../../../__test-helpers';
import {TestOverridesArg} from '../../../test-helpers/test-config';

interface WebhookHeaders {
  [key: string]: string;
  'X-Shopify-Shop-Domain': string;
  'X-Shopify-Topic': string;
  'X-Shopify-API-Version': string;
  'X-Shopify-Webhook-Id': string;
  'X-Shopify-Hmac-Sha256': string;
}

describe('Webhook validation', () => {
  it('returns context when there is no session', async () => {
    // GIVEN
    const sessionStorage = new MemorySessionStorage();
    const shopify = shopifyApp(testConfig({sessionStorage}));
    const body = {some: 'data'};

    // WHEN
    const {
      admin,
      apiVersion,
      session: actualSession,
      shop,
      topic,
      webhookId,
      payload,
    } = await shopify.authenticate.webhook(
      new Request(`${APP_URL}/webhooks`, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: webhookHeaders(JSON.stringify(body)),
      }),
    );

    // THEN
    expect(apiVersion).toBe('2023-01');
    expect(shop).toBe(TEST_SHOP);
    expect(topic).toBe('APP_UNINSTALLED');
    expect(webhookId).toBe('1234567890');
    expect(payload).toEqual(body);

    expect(admin).toBeUndefined();
    expect(actualSession).toBeUndefined();
  });

  describe('returns context with session when there is a session', () => {
    expectAdminApiClient(async () => {
      // GIVEN
      const sessionStorage = new MemorySessionStorage();
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const body = {some: 'data'};

      const expectedSession = new Session({
        id: `offline_${TEST_SHOP}`,
        shop: TEST_SHOP,
        isOnline: false,
        state: 'test',
        accessToken: 'totally_real_token',
      });
      await sessionStorage.storeSession(expectedSession);

      const requestURL = `${APP_URL}/webhooks`;
      const requestOptions = {
        method: 'POST',
        body: JSON.stringify(body),
        headers: webhookHeaders(JSON.stringify(body)),
      };

      // WHEN
      const {
        admin,
        apiVersion,
        session: actualSession,
        shop,
        topic,
        webhookId,
        payload,
      } = await shopify.authenticate.webhook(
        new Request(requestURL, requestOptions),
      );

      // THEN
      expect(apiVersion).toBe('2023-01');
      expect(shop).toBe(TEST_SHOP);
      expect(topic).toBe('APP_UNINSTALLED');
      expect(webhookId).toBe('1234567890');
      expect(actualSession).toBe(expectedSession);
      expect(payload).toEqual(body);

      if (!admin) throw new Error('Expected admin to be defined');
      if (!actualSession) throw new Error('Expected session to be defined');

      return {admin, expectedSession, actualSession};
    });
  });

  it('throws a 401 on invalid HMAC', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const response = await getThrownResponse(
      shopify.authenticate.webhook,
      new Request(`${APP_URL}/webhooks`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: webhookHeaders(JSON.stringify({}), {
          'X-Shopify-Hmac-Sha256': 'invalid_hmac',
        }),
      }),
    );

    // THEN
    expect(response.status).toBe(401);
  });

  it.each([
    'X-Shopify-Shop-Domain',
    'X-Shopify-Topic',
    'X-Shopify-API-Version',
    'X-Shopify-Webhook-Id',
    'X-Shopify-Hmac-Sha256',
  ])('throws a 400 when header %s is missing', async (header) => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const response = await getThrownResponse(
      shopify.authenticate.webhook,
      new Request(`${APP_URL}/webhooks`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: webhookHeaders(JSON.stringify({}), {[header]: ''}),
      }),
    );

    // THEN
    expect(response.status).toBe(400);
  });

  it('throws a 405 Method Not Allowed on non-POST requests', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const response = await getThrownResponse(
      shopify.authenticate.webhook,
      new Request(`${APP_URL}/webhooks`, {
        method: 'GET',
        headers: webhookHeaders(JSON.stringify({})),
      }),
    );

    // THEN
    expect(response.status).toBe(405);
  });

  describe('Events webhook validation', () => {
    it('returns context with events fields when there is no session', async () => {
      // GIVEN
      const sessionStorage = new MemorySessionStorage();
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const body = {some: 'data'};
      const bodyString = JSON.stringify(body);

      // WHEN
      const result = await shopify.authenticate.webhook(
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: bodyString,
          headers: eventsWebhookHeaders(bodyString),
        }),
      );

      // THEN
      expect(result.webhookType).toBe('events');
      expect(result.apiVersion).toBe('2023-01');
      expect(result.shop).toBe(TEST_SHOP);
      expect(result.topic).toBe('PRODUCT');
      expect(result.webhookId).toBe('webhook-456');
      expect(result.handle).toBe('my-handle');
      expect(result.action).toBe('update');
      expect(result.triggeredAt).toBe('2026-01-27T12:00:00Z');
      expect(result.payload).toEqual(body);

      expect(result.admin).toBeUndefined();
      expect(result.session).toBeUndefined();
    });

    it('returns webhookType webhooks for traditional webhooks', async () => {
      // GIVEN
      const sessionStorage = new MemorySessionStorage();
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const body = {some: 'data'};

      // WHEN
      const result = await shopify.authenticate.webhook(
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: JSON.stringify(body),
          headers: webhookHeaders(JSON.stringify(body)),
        }),
      );

      // THEN
      expect(result.webhookType).toBe('webhooks');
    });

    it('throws a 401 on invalid events HMAC', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const response = await getThrownResponse(
        shopify.authenticate.webhook,
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: JSON.stringify({}),
          headers: eventsWebhookHeaders(JSON.stringify({}), {
            'shopify-hmac-sha256': 'invalid_hmac',
            'X-Shopify-Hmac-Sha256': 'invalid_hmac',
          }),
        }),
      );

      // THEN
      expect(response.status).toBe(401);
    });
  });

  describe('Offline token expiration handling', () => {
    it.each(['invalid_request', 'invalid_grant'])(
      'returns a sessionless context when offline token refresh fails with %s',
      async (errorCode) => {
        const sessionStorage = new MemorySessionStorage();
        const shopify = shopifyApp(testConfig({sessionStorage}));
        await setUpValidSession(sessionStorage, {
          expires: new Date(Date.now() - 1000),
          refreshToken: 'invalid-refresh-token',
        });

        await mockExternalRequest({
          request: new Request(
            `https://${TEST_SHOP}/admin/oauth/access_token`,
            {
              method: 'POST',
            },
          ),
          response: new Response(JSON.stringify({error: errorCode}), {
            status: 401,
            statusText: 'Unauthorized',
          }),
        });

        const body = JSON.stringify({some: 'data'});
        const result = await shopify.authenticate.webhook(
          new Request(`${APP_URL}/webhooks`, {
            method: 'POST',
            body,
            headers: webhookHeaders(body),
          }),
        );

        expect(result.session).toBeUndefined();
        expect(result.admin).toBeUndefined();
      },
    );

    it('uses a newer offline session after an invalid_grant refresh race', async () => {
      const sessionStorage = new MemorySessionStorage();
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const staleSession = await setUpValidSession(sessionStorage, {
        expires: new Date(Date.now() - 1000),
        accessToken: 'stale-access-token',
        refreshToken: 'stale-refresh-token',
      });
      const currentSession = await setUpValidSession(sessionStorage, {
        expires: new Date(Date.now() + 60 * 60 * 1000),
        accessToken: 'current-access-token',
        refreshToken: 'current-refresh-token',
      });
      const loadStoredSession = sessionStorage.loadSession.bind(sessionStorage);
      jest
        .spyOn(sessionStorage, 'loadSession')
        .mockResolvedValueOnce(staleSession)
        .mockImplementation(loadStoredSession);

      await mockExternalRequest({
        request: new Request(`https://${TEST_SHOP}/admin/oauth/access_token`, {
          method: 'POST',
        }),
        response: new Response(JSON.stringify({error: 'invalid_grant'}), {
          status: 401,
          statusText: 'Unauthorized',
        }),
      });

      const body = JSON.stringify({some: 'data'});
      const result = await shopify.authenticate.webhook(
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body,
          headers: webhookHeaders(body),
        }),
      );

      expect(result.session?.accessToken).toBe(currentSession.accessToken);
      expect(result.session?.refreshToken).toBe(currentSession.refreshToken);
      expect(result.admin).toBeDefined();
    });

    it.each([401, 429, 500, 503])(
      'preserves webhook retries when refresh returns %s',
      async (status) => {
        const sessionStorage = new MemorySessionStorage();
        const shopify = shopifyApp(testConfig({sessionStorage}));
        await setUpValidSession(sessionStorage, {
          expires: new Date(Date.now() - 1000),
          refreshToken: 'invalid-refresh-token',
        });

        await mockExternalRequest({
          request: new Request(
            `https://${TEST_SHOP}/admin/oauth/access_token`,
            {
              method: 'POST',
            },
          ),
          response: new Response(
            JSON.stringify({error: 'temporarily_unavailable'}),
            {
              status,
              statusText: 'Temporarily unavailable',
            },
          ),
        });

        const body = JSON.stringify({some: 'data'});
        const result = shopify.authenticate.webhook(
          new Request(`${APP_URL}/webhooks`, {
            method: 'POST',
            body,
            headers: webhookHeaders(body),
          }),
        );

        await expect(result).rejects.toMatchObject({status: 500});
      },
    );

    it('propagates session storage failures instead of returning a sessionless context', async () => {
      const sessionStorage = new MemorySessionStorage();
      const failure = new Response(undefined, {status: 500});
      jest.spyOn(sessionStorage, 'loadSession').mockRejectedValue(failure);
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const body = JSON.stringify({some: 'data'});
      await expect(
        shopify.authenticate.webhook(
          new Request(`${APP_URL}/webhooks`, {
            method: 'POST',
            body,
            headers: webhookHeaders(body),
          }),
        ),
      ).rejects.toBe(failure);
    });

    expectTokenRefresh(
      async (
        sessionStorage: SessionStorage,
        session: Session,
        configOverrides: TestOverridesArg,
      ) => {
        const shopify = shopifyApp(
          testConfig({
            sessionStorage,
            ...configOverrides,
          }) as any,
        );

        const body = {some: 'data'};
        const bodyString = JSON.stringify(body);

        const request = new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: bodyString,
          headers: webhookHeaders(bodyString),
        });

        const {session: actualSession} =
          await shopify.authenticate.webhook(request);

        if (!actualSession) {
          throw new Error('No session returned from webhook authentication');
        }

        return actualSession;
      },
    );
  });

  describe('RFC 9421 webhook signature verification', () => {
    it('authenticates a valid RFC 9421 signed webhook request', async () => {
      const sessionStorage = new MemorySessionStorage();
      const shopify = shopifyApp(testConfig({sessionStorage}));
      const body = {some: 'data'};
      const bodyString = JSON.stringify(body);
      const now = Math.trunc(Date.now() / 1000);

      const {apiVersion, shop, topic, webhookId, payload} =
        await shopify.authenticate.webhook(
          new Request(`${APP_URL}/webhooks`, {
            method: 'POST',
            body: bodyString,
            headers: rfc9421WebhookHeaders(bodyString, {created: now}),
          }),
        );

      expect(apiVersion).toBe('2023-01');
      expect(shop).toBe(TEST_SHOP);
      expect(topic).toBe('APP_UNINSTALLED');
      expect(webhookId).toBe('1234567890');
      expect(payload).toEqual(body);
    });

    it('throws a 401 on an expired RFC 9421 signature even when legacy HMAC is valid', async () => {
      const shopify = shopifyApp(testConfig());
      const bodyString = JSON.stringify({some: 'data'});
      const expiredCreated = Math.trunc(Date.now() / 1000) - 600;

      const response = await getThrownResponse(
        shopify.authenticate.webhook,
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: bodyString,
          headers: rfc9421WebhookHeaders(bodyString, {
            created: expiredCreated,
            expires: expiredCreated + 300,
          }),
        }),
      );

      expect(response.status).toBe(401);
    });

    it('throws a 401 on a tampered RFC 9421 webhook header even when legacy HMAC is valid', async () => {
      const shopify = shopifyApp(testConfig());
      const bodyString = JSON.stringify({some: 'data'});
      const now = Math.trunc(Date.now() / 1000);
      const signedHeaders = rfc9421WebhookHeaders(bodyString, {created: now});

      const response = await getThrownResponse(
        shopify.authenticate.webhook,
        new Request(`${APP_URL}/webhooks`, {
          method: 'POST',
          body: bodyString,
          headers: {
            ...signedHeaders,
            'X-Shopify-Topic': 'orders/create',
          },
        }),
      );

      expect(response.status).toBe(401);
    });
  });
});

function rfc9421WebhookHeaders(
  body: string,
  {
    created,
    expires = created + 300,
  }: {
    created: number;
    expires?: number;
  },
): Record<string, string> {
  const digestB64 = crypto
    .createHash('sha256')
    .update(body, 'utf8')
    .digest('base64');
  const contentDigest = `sha-256=:${digestB64}:`;

  const baseHeaders: Record<string, string> = {
    'Content-Digest': contentDigest,
    'Content-Type': 'application/json',
    'Shopify-Api-Key': API_KEY,
    'X-Shopify-API-Version': '2023-01',
    'X-Shopify-Hmac-Sha256': getHmac(body),
    'X-Shopify-Shop-Domain': TEST_SHOP,
    'X-Shopify-Topic': 'app/uninstalled',
    'X-Shopify-Webhook-Id': '1234567890',
  };

  const components = [
    'content-digest',
    'content-type',
    'shopify-api-key',
    'x-shopify-api-version',
    'x-shopify-shop-domain',
    'x-shopify-topic',
    'x-shopify-webhook-id',
  ];

  const lowerValues: Record<string, string> = {
    'content-digest': contentDigest,
    'content-type': 'application/json',
    'shopify-api-key': API_KEY,
    'x-shopify-api-version': '2023-01',
    'x-shopify-shop-domain': TEST_SHOP,
    'x-shopify-topic': 'app/uninstalled',
    'x-shopify-webhook-id': '1234567890',
  };

  const componentList = components.map((c) => `"${c}"`).join(' ');
  const sigParams = `(${componentList});created=${created};expires=${expires};keyid="${API_KEY}";alg="hmac-sha256";tag="shopify-webhook-v1"`;
  const signatureBase = [
    ...components.map((c) => `"${c}": ${lowerValues[c]}`),
    `"@signature-params": ${sigParams}`,
  ].join('\n');

  const sigB64 = crypto
    .createHmac('sha256', API_SECRET_KEY)
    .update(signatureBase, 'utf8')
    .digest('base64');

  return {
    ...baseHeaders,
    'Signature-Input': `shopify-webhook=${sigParams}`,
    Signature: `shopify-webhook=:${sigB64}:`,
  };
}

function webhookHeaders(
  body: string,
  overrides: Partial<WebhookHeaders> = {},
): WebhookHeaders {
  return {
    'X-Shopify-Shop-Domain': TEST_SHOP,
    'X-Shopify-Topic': 'app/uninstalled',
    'X-Shopify-API-Version': '2023-01',
    'X-Shopify-Webhook-Id': '1234567890',
    'X-Shopify-Hmac-Sha256': getHmac(body),
    ...overrides,
  };
}

function eventsWebhookHeaders(
  body: string,
  overrides: Record<string, string> = {},
): Record<string, string> {
  const hmac = getHmac(body);
  return {
    'X-Shopify-Shop-Domain': TEST_SHOP,
    'X-Shopify-Topic': 'Product',
    'X-Shopify-API-Version': '2023-01',
    'X-Shopify-Webhook-Id': 'evt-123',
    'X-Shopify-Hmac-Sha256': hmac,
    // New shopify-* headers
    'shopify-shop-domain': TEST_SHOP,
    'shopify-topic': 'Product',
    'shopify-api-version': '2023-01',
    'shopify-hmac-sha256': hmac,
    'shopify-webhook-id': 'webhook-456',
    'shopify-handle': 'my-handle',
    'shopify-action': 'update',
    'shopify-triggered-at': '2026-01-27T12:00:00Z',
    ...overrides,
  };
}
