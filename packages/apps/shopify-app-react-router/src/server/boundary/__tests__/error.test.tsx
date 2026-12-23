import {boundary, shopifyApp} from '../../index';
import {
  APP_URL,
  TEST_SHOP,
  getThrownResponse,
  testConfig,
} from '../../__test-helpers';

describe('Error boundary', () => {
  it('returns a response body when handling a route error response', () => {
    // WHEN
    const result = boundary.error({
      status: 401,
      statusText: 'Unauthorized',
      internal: false,
      data: 'Handling response',
    });

    // THEN
    expect(result).toEqual(<div>Handling response</div>);
  });

  it('uses the fallback body when a route error response has no data', () => {
    // WHEN
    const result = boundary.error({
      status: 500,
      statusText: 'Internal Server Error',
      internal: true,
      data: undefined,
    });

    // THEN
    expect(result).toEqual(<div>Handling response</div>);
  });

  it('renders the body of a response thrown by the app as text', () => {
    // GIVEN
    const body = 'Widget <img src=x onerror=alert(1)> not found';
    const error = {
      internal: false,
      status: 404,
      statusText: 'Not Found',
      data: body,
    };

    // WHEN
    const result = boundary.error(error);

    // THEN
    expect(result).toEqual(<div>{body}</div>);
  });

  it('renders the App Bridge response thrown by authenticate.admin as HTML', async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const url = `${APP_URL}/auth/exit-iframe?exitIframe=${encodeURIComponent('/my-path')}&shop=${TEST_SHOP}`;
    const response = await getThrownResponse(
      shopify.authenticate.admin,
      new Request(url),
    );
    const html = await response.text();
    const error = {
      internal: false,
      status: response.status,
      statusText: response.statusText,
      data: html,
    };

    // WHEN
    const result = boundary.error(error);

    // THEN
    expect(html).toContain('<script');
    expect(result).toEqual(<div dangerouslySetInnerHTML={{__html: html}} />);
  });

  it("doesn't show the App Bridge response as text when it arrives without its status text", async () => {
    // GIVEN
    const shopify = shopifyApp(testConfig());
    const url = `${APP_URL}/auth/exit-iframe?exitIframe=${encodeURIComponent('/my-path')}&shop=${TEST_SHOP}`;
    const response = await getThrownResponse(
      shopify.authenticate.admin,
      new Request(url),
    );
    const error = {
      internal: false,
      status: response.status,
      statusText: '',
      data: await response.text(),
    };

    // WHEN
    const result = boundary.error(error);

    // THEN
    expect(result).toEqual(<div>Handling response</div>);
  });

  it('throws an error when handling an unknown error', () => {
    // WHEN
    const result = () => boundary.error(new Error());

    // THEN
    expect(result).toThrow();
  });
});
