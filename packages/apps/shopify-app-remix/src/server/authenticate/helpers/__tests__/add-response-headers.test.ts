import {shopifyApp} from '../../..';
import {
  APP_URL,
  TEST_SHOP,
  expectDocumentRequestHeaders,
  testConfig,
} from '../../../__test-helpers';

describe('addDocumentResponseHeaders', () => {
  it.each([true, false])(
    'adds frame-ancestors CSP headers when embedded = %s',
    (isEmbeddedApp) => {
      // GIVEN
      const shopify = shopifyApp(testConfig({isEmbeddedApp}));
      const request = new Request(`${APP_URL}?shop=${TEST_SHOP}`);
      const response = new Response();

      // WHEN
      shopify.addDocumentResponseHeaders(request, response.headers);

      // THEN
      expectDocumentRequestHeaders(response, isEmbeddedApp);
    },
  );

  it.each(['', '?shop=attacker.example', '?shop=*'])(
    'only allows the Shopify admin to frame an embedded app when the query is "%s"',
    (query) => {
      // GIVEN
      const shopify = shopifyApp(testConfig());
      const request = new Request(`${APP_URL}${query}`);
      const response = new Response();

      // WHEN
      shopify.addDocumentResponseHeaders(request, response.headers);

      // THEN
      expect(response.headers.get('Content-Security-Policy')).toEqual(
        'frame-ancestors https://admin.shopify.com https://*.spin.dev https://admin.myshopify.io https://admin.shop.dev;',
      );
    },
  );

  it('keeps a policy the app has already set when the request has no valid shop', () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const request = new Request(APP_URL);
    const response = new Response(null, {
      headers: {'Content-Security-Policy': "script-src 'self'"},
    });

    // WHEN
    shopify.addDocumentResponseHeaders(request, response.headers);

    // THEN
    expect(response.headers.get('Content-Security-Policy')).toEqual(
      "script-src 'self', frame-ancestors https://admin.shopify.com https://*.spin.dev https://admin.myshopify.io https://admin.shop.dev;",
    );
  });
});
