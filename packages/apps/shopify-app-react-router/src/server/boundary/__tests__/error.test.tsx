import {boundary, shopifyApp} from '../../index';
import {
  APP_URL,
  TEST_SHOP,
  getThrownResponse,
  testConfig,
} from '../../__test-helpers';

describe('Error boundary', () => {
  it('returns a string when handling an ErrorResponse', () => {
    // WHEN
    const result = boundary.error(new ErrorResponse());

    // THEN
    expect(result).toEqual(<div>Handling response</div>);
  });

  it('returns a string when handling an ErrorResponseImpl', () => {
    // WHEN
    const result = boundary.error(new ErrorResponseImpl());

    // THEN
    expect(result).toEqual(<div>Handling response</div>);
  });

  it('renders the body of a response thrown by the app as text', () => {
    // GIVEN
    const body = 'Widget <img src=x onerror=alert(1)> not found';
    const error = Object.assign(new ErrorResponseImpl(), {
      status: 404,
      statusText: 'Not Found',
      data: body,
    });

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
    const error = Object.assign(new ErrorResponseImpl(), {
      status: response.status,
      statusText: response.statusText,
      data: html,
    });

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
    const error = Object.assign(new ErrorResponseImpl(), {
      status: response.status,
      statusText: '',
      data: await response.text(),
    });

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

class ErrorResponse extends Error {}
class ErrorResponseImpl extends Error {}
