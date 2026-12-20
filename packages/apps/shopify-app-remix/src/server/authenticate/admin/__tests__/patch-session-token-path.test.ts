import {shopifyApp} from '../../..';
import {APP_BRIDGE_URL} from '../../const';
import {
  APP_URL,
  TEST_SHOP,
  expectDocumentRequestHeaders,
  getThrownResponse,
  testConfig,
} from '../../../__test-helpers';

describe('authorize.admin path session token path', () => {
  test('Uses AppBridge to get a session token if the URL is for auth.patchSessionTokenPath', async () => {
    // GIVEN
    const config = testConfig();
    const shopify = shopifyApp(config);

    // WHEN
    const url = `${APP_URL}/auth/session-token?shop=${TEST_SHOP}`;
    const response = await getThrownResponse(
      shopify.authenticate.admin,
      new Request(url),
    );

    // THEN
    expect(response.status).toBe(200);
    expectDocumentRequestHeaders(response, config.isEmbeddedApp);
    expect(response.headers.get('content-type')).toBe(
      'text/html;charset=utf-8',
    );
    expect((await response.text()).trim()).toBe(
      `<script data-api-key="${config.apiKey}" src="${APP_BRIDGE_URL}"></script>`,
    );
  });

  test('Uses AppBridge to get a session token if the URL is for auth.patchSessionTokenPath and authPathPrefix is configured', async () => {
    // GIVEN
    const authPathPrefix = '/shopify';
    const config = testConfig({authPathPrefix});
    const shopify = shopifyApp(config);

    // WHEN
    const url = `${APP_URL}${authPathPrefix}/session-token?shop=${TEST_SHOP}`;
    const response = await getThrownResponse(
      shopify.authenticate.admin,
      new Request(url),
    );

    // THEN
    expect(response.status).toBe(200);
    expectDocumentRequestHeaders(response, config.isEmbeddedApp);
    expect(response.headers.get('content-type')).toBe(
      'text/html;charset=utf-8',
    );
    expect((await response.text()).trim()).toContain(
      `<script data-api-key="${config.apiKey}" src="${APP_BRIDGE_URL}"></script>`,
    );
  });

  test.each(['', '?shop=attacker.example', '?shop=*'])(
    'Only allows the Shopify admin to frame the bounce page when the query is "%s"',
    async (query) => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const response = await getThrownResponse(
        shopify.authenticate.admin,
        new Request(`${APP_URL}/auth/session-token${query}`),
      );

      // THEN
      expect(response.status).toBe(200);
      expect(response.headers.get('Content-Security-Policy')).toEqual(
        'frame-ancestors https://admin.shopify.com https://*.spin.dev https://admin.myshopify.io https://admin.shop.dev;',
      );
    },
  );
});
