import {shopifyApp} from '../../..';
import {APP_BRIDGE_URL, CDN_URL} from '../../const';
import {
  APP_URL,
  TEST_SHOP,
  expectDocumentRequestHeaders,
  testConfig,
} from '../../../__test-helpers';

describe('addDocumentResponseHeaders', () => {
  it('adds frame-ancestors CSP headers for embedded apps', () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const request = new Request(`${APP_URL}?shop=${TEST_SHOP}`);
    const response = new Response();

    // WHEN
    shopify.addDocumentResponseHeaders(request, response.headers);

    // THEN
    expectDocumentRequestHeaders(response, true);
  });

  it('preloads the Polaris 2.x script by default', () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const request = new Request(`${APP_URL}?shop=${TEST_SHOP}`);
    const response = new Response();

    // WHEN
    shopify.addDocumentResponseHeaders(request, response.headers);

    // THEN
    expect(response.headers.get('Link')).toContain(
      '<https://cdn.shopify.com/shopifycloud/polaris-2.js>; rel="preload"; as="script"',
    );
  });

  it('uses a custom polarisUrl in the preload Link header when configured', () => {
    // GIVEN
    const polarisUrl = 'https://cdn.shopify.com/shopifycloud/polaris-1.1-rc.js';
    const shopify = shopifyApp(testConfig({polarisUrl}));
    const request = new Request(`${APP_URL}?shop=${TEST_SHOP}`);
    const response = new Response();

    // WHEN
    shopify.addDocumentResponseHeaders(request, response.headers);

    // THEN
    expect(response.headers.get('Link')).toEqual(
      `<${CDN_URL}>; rel="preconnect", <${APP_BRIDGE_URL}>; rel="preload"; as="script", <${polarisUrl}>; rel="preload"; as="script"`,
    );
  });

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
