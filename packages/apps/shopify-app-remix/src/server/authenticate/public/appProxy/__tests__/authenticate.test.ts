import {createSHA256HMAC, HashFormat} from '@shopify/shopify-api/runtime';
import {LogSeverity, Session} from '@shopify/shopify-api';
import {SessionStorage} from '@shopify/shopify-app-session-storage';

import {shopifyApp} from '../../../..';
import {
  API_SECRET_KEY,
  APP_URL,
  TEST_SHOP,
  expectAdminApiClient,
  expectStorefrontApiClient,
  expectTokenRefresh,
  getThrownResponse,
  setUpValidSession,
  testConfig,
} from '../../../../__test-helpers';
import {TestOverridesArg} from '../../../../test-helpers/test-config';

describe('authenticating app proxy requests', () => {
  it('Throws a 400 response if there is no signature param', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('timestamp', secondsInPast(10));

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the signature param is incorrect', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('timestamp', secondsInPast(1));
    url.searchParams.set('signature', 'not-the-right-signature');

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the timestamp is more than 90 seconds old', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('timestamp', secondsInPast(100));
    url.searchParams.set('signature', await createAppProxyHmac(url));

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the timestamp is more than 90 seconds in the future', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('timestamp', secondsInFuture(100));
    url.searchParams.set('signature', await createAppProxyHmac(url));

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the timestamp is missing', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('signature', await createAppProxyHmac(url));

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the timestamp is not a number', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());

    // WHEN
    const url = new URL(APP_URL);
    url.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('timestamp', 'not-a-number');
    url.searchParams.set('signature', await createAppProxyHmac(url));

    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  it('Throws a 400 response if the shop param appears more than once', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const url = new URL(APP_URL);
    url.searchParams.append('shop', 'victim-shop.myshopify.com');
    url.searchParams.append('shop', TEST_SHOP);
    url.searchParams.set('timestamp', secondsInPast(1));

    const signedUrl = new URL(url);
    signedUrl.searchParams.delete('shop');
    signedUrl.searchParams.set('shop', TEST_SHOP);
    url.searchParams.set('signature', await createAppProxyHmac(signedUrl));

    // WHEN
    const response = await getThrownResponse(
      shopify.authenticate.public.appProxy,
      new Request(url.toString()),
    );

    // THEN
    expect(response.status).toBe(400);
    expect(response.statusText).toBe('Bad Request');
  });

  describe('Valid requests return a liquid helper', () => {
    it('Returns a Response with Content-Type: application/liquid and status 200 by default', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const {liquid} = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );
      const response = liquid('Liquid template {{shop.name}}');

      // THEN
      expect(response.status).toBe(200);
      expect(await response.text()).toBe('Liquid template {{shop.name}}');
      expect(response.headers.get('Content-Type')).toBe('application/liquid');
    });

    it('Returns a Response with status equal to init if init is number', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const {liquid} = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );
      const response = liquid('Liquid template {{shop.name}}', 400);

      // THEN
      expect(response.status).toBe(400);
    });

    it('Returns a Response with properties from init in init is an object', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const {liquid} = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );
      const response = liquid('Liquid template {{shop.name}}', {
        headers: {
          my: 'header',
        },
        status: 300,
        statusText: 'Oops',
      });

      // THEN
      expect(response.headers.get('my')).toBe('header');
      expect(response.headers.get('Content-Type')).toBe('application/liquid');
      expect(response.status).toBe(300);
      expect(response.statusText).toBe('Oops');
    });

    it('Returns a Response body with layout {% layout none %} if layout is false', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const {liquid} = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );
      const response = liquid('Liquid template {{shop.name}}', {
        layout: false,
      });

      // THEN
      expect(await response.text()).toBe(
        '{% layout none %} Liquid template {{shop.name}}',
      );
    });

    it('Returns a Response body combining layout and initOptions', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const {liquid} = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );
      const response = liquid('Liquid template {{shop.name}}', {
        status: 400,
        layout: false,
      });

      // THEN
      expect(response.status).toBe(400);
      expect(await response.text()).toBe(
        '{% layout none %} Liquid template {{shop.name}}',
      );
    });

    describe('form action parsing', () => {
      it('adds trailing slashes to relative URLs', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<form action="/foo"></form>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('<form action="/foo/"></form>');
      });

      it('preserves search params when adding trailing slashes', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<form action="/foo?bar=baz"></form>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe(
          '<form action="/foo/?bar=baz"></form>',
        );
      });

      it('does not alter absolute URLs', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<form action="/foo?bar=baz"></form>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe(
          '<form action="/foo/?bar=baz"></form>',
        );
      });
    });

    describe('link href parsing', () => {
      it('adds trailing slashes to relative URLs', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<a href="/foo"></a>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('<a href="/foo/"></a>');
      });

      it('preserves search params when adding trailing slashes', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<a href="/foo?bar=baz"></a>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('<a href="/foo/?bar=baz"></a>');
      });

      it('does not alter absolute URLs', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig());

        // WHEN
        const {liquid} = await shopify.authenticate.public.appProxy(
          await getValidRequest(),
        );
        const response = liquid('<a href="/foo?bar=baz"></a>');

        // THEN
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('<a href="/foo/?bar=baz"></a>');
      });
    });
  });

  describe('Valid requests with no session', () => {
    it('does not log the query parameters', async () => {
      // GIVEN
      const logFn = jest.fn();
      const shopify = shopifyApp(
        testConfig({logger: {log: logFn, level: LogSeverity.Debug}}),
      );
      const url = new URL(APP_URL);
      url.searchParams.set('shop', TEST_SHOP);
      url.searchParams.set('logged_in_customer_id', '9876543210');
      url.searchParams.set('timestamp', secondsInPast(1));
      const signature = await createAppProxyHmac(url);
      url.searchParams.set('signature', signature);

      // WHEN
      await shopify.authenticate.public.appProxy(new Request(url.toString()));

      // THEN
      expect(logFn).toHaveBeenCalledWith(
        LogSeverity.Debug,
        expect.stringContaining('Could not find offline session'),
      );
      for (const [, message] of logFn.mock.calls) {
        expect(message).not.toContain('9876543210');
        expect(message).not.toContain(signature);
      }
    });

    it('Returns AppProxy Context ', async () => {
      // GIVEN
      const config = testConfig();
      const shopify = shopifyApp(config);

      // WHEN
      const context = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );

      // THEN
      expect(context).toStrictEqual({
        session: undefined,
        admin: undefined,
        storefront: undefined,
        liquid: expect.any(Function),
      });
    });
  });

  describe('Valid requests with a session return an admin API client', () => {
    expectAdminApiClient(async () => {
      const shopify = shopifyApp(testConfig());
      const expectedSession = await setUpValidSession(shopify.sessionStorage, {
        isOnline: false,
      });

      const result = await shopify.authenticate.public.appProxy(
        await getValidRequest(),
      );

      if (!result.admin) {
        throw new Error('No admin client');
      }
      if (!result.session) {
        throw new Error('No session');
      }

      return {
        admin: result.admin,
        expectedSession,
        actualSession: result.session,
      };
    });
  });

  describe('Valid requests with a session return a Storefront API client', () => {
    expectStorefrontApiClient(async () => {
      const shopify = shopifyApp(testConfig());
      const expectedSession = await setUpValidSession(shopify.sessionStorage, {
        isOnline: false,
      });

      const {storefront, session: actualSession} =
        await shopify.authenticate.public.appProxy(await getValidRequest());

      if (!storefront) {
        throw new Error('No storefront client');
      }

      return {storefront, expectedSession, actualSession};
    });
  });

  describe('Valid requests with expired offline session', () => {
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

        const url = new URL(APP_URL);
        url.searchParams.set('shop', session.shop);
        url.searchParams.set('timestamp', secondsInPast(1));
        url.searchParams.set('signature', await createAppProxyHmac(url));
        const request = new Request(url.toString());

        const context = await shopify.authenticate.public.appProxy(request);

        if (!context.session) {
          throw new Error('No session returned from app proxy authentication');
        }
        return context.session;
      },
    );
  });
});

async function getValidRequest(): Promise<Request> {
  const url = new URL(APP_URL);
  url.searchParams.set('shop', TEST_SHOP);
  url.searchParams.set('timestamp', secondsInPast(1));
  url.searchParams.set('signature', await createAppProxyHmac(url));

  return new Request(url.toString());
}

async function createAppProxyHmac(url: URL): Promise<string> {
  const params = Object.fromEntries(url.searchParams.entries());
  const string = Object.entries(params)
    .sort(([val1], [val2]) => val1.localeCompare(val2))
    .reduce((acc, [key, value]) => {
      return `${acc}${key}=${Array.isArray(value) ? value.join(',') : value}`;
    }, '');

  return createSHA256HMAC(API_SECRET_KEY, string, HashFormat.Hex);
}

function secondsInPast(seconds: number): string {
  const now = Math.trunc(Date.now() / 1000);

  return String(now - seconds);
}

function secondsInFuture(seconds: number): string {
  const now = Math.trunc(Date.now() / 1000);

  return String(now + seconds);
}
