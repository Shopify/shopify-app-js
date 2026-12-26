import {LogSeverity, SESSION_COOKIE_NAME, Session} from '@shopify/shopify-api';

import {shopifyApp} from '../../..';
import {
  APP_URL,
  BASE64_HOST,
  TEST_SHOP,
  getJwt,
  getThrownResponse,
  setUpValidSession,
  signRequestCookie,
  testConfig,
} from '../../../__test-helpers';

describe('authorize.session token header path', () => {
  describe('errors', () => {
    it('throws a 401 if the session token is invalid', async () => {
      // GIVEN
      const shopify = shopifyApp(testConfig());

      // WHEN
      const response = await getThrownResponse(
        shopify.authenticate.admin,
        new Request(`${APP_URL}?shop=${TEST_SHOP}&host=${BASE64_HOST}`, {
          headers: {Authorization: 'Bearer im-a-valid-token-promise'},
        }),
      );

      // THEN
      expect(response.status).toBe(401);
    });
  });

  describe.each([true, false])(
    'success cases when isOnline: %s',
    (isOnline) => {
      it('returns context when session exists for embedded apps', async () => {
        // GIVEN
        const shopify = shopifyApp(testConfig({useOnlineTokens: isOnline}));

        const testSession = await setUpValidSession(shopify.sessionStorage, {
          isOnline,
        });

        // WHEN
        const {token, payload} = await getJwt();
        const {sessionToken, session} = await shopify.authenticate.admin(
          new Request(`${APP_URL}?shop=${TEST_SHOP}&host=${BASE64_HOST}`, {
            headers: {Authorization: `Bearer ${token}`},
          }),
        );

        // THEN
        expect(sessionToken).toEqual(payload);
        expect(session).toBe(testSession);
      });

      it('returns context when session exists for non-embedded apps', async () => {
        // GIVEN
        const shopify = shopifyApp(
          testConfig({isEmbeddedApp: false, useOnlineTokens: isOnline}),
        );

        let testSession: Session;
        testSession = await setUpValidSession(shopify.sessionStorage);
        if (isOnline) {
          testSession = await setUpValidSession(shopify.sessionStorage, {
            isOnline: true,
          });
        }

        // WHEN
        const request = new Request(
          `${APP_URL}?shop=${TEST_SHOP}&host=${BASE64_HOST}`,
        );
        await signRequestCookie({
          request,
          cookieName: SESSION_COOKIE_NAME,
          cookieValue: testSession.id,
        });
        const {session} = await shopify.authenticate.admin(request);

        // THEN
        expect(session).toBe(testSession);
      });
    },
  );

  describe('logging', () => {
    it('does not log the session token', async () => {
      // GIVEN
      const logFn = jest.fn();
      const shopify = shopifyApp(
        testConfig({logger: {log: logFn, level: LogSeverity.Debug}}),
      );
      await setUpValidSession(shopify.sessionStorage);

      // WHEN
      const {token} = await getJwt();
      await shopify.authenticate.admin(
        new Request(APP_URL, {
          headers: {Authorization: `Bearer ${token}`},
        }),
      );

      // THEN
      expect(logFn).toHaveBeenCalledWith(
        LogSeverity.Debug,
        expect.stringContaining('Attempting to authenticate session token'),
      );
      for (const [, message] of logFn.mock.calls) {
        expect(message).not.toContain(token);
      }
    });

    it('logs the shop from the session token instead of null', async () => {
      // GIVEN
      const logFn = jest.fn();
      const shopify = shopifyApp(
        testConfig({logger: {log: logFn, level: LogSeverity.Debug}}),
      );
      await setUpValidSession(shopify.sessionStorage);

      // WHEN
      const {token} = await getJwt();
      await shopify.authenticate.admin(
        new Request(APP_URL, {
          headers: {Authorization: `Bearer ${token}`},
        }),
      );

      // THEN
      expect(logFn).toHaveBeenCalledWith(
        LogSeverity.Info,
        expect.stringContaining(
          `Authenticating admin request | {shop: ${TEST_SHOP}}`,
        ),
      );
    });

    it.each(['header', 'search param'])(
      'does not log the session token sent in the %s',
      async (source) => {
        // GIVEN
        const logFn = jest.fn();
        const shopify = shopifyApp(
          testConfig({logger: {log: logFn, level: LogSeverity.Debug}}),
        );
        const testSession = await setUpValidSession(shopify.sessionStorage);

        // WHEN
        const {token} = await getJwt();
        const url = new URL(
          `${APP_URL}?embedded=1&shop=${TEST_SHOP}&host=${BASE64_HOST}`,
        );
        const headers = new Headers();
        if (source === 'header') {
          headers.set('Authorization', `Bearer ${token}`);
        } else {
          url.searchParams.set('id_token', token);
        }
        const {session} = await shopify.authenticate.admin(
          new Request(url, {headers}),
        );

        // THEN
        expect(session).toBe(testSession);
        expect(logFn).toHaveBeenCalledWith(
          LogSeverity.Debug,
          expect.stringContaining('Attempting to authenticate session token'),
        );
        expect(logFn).not.toHaveBeenCalledWith(
          expect.anything(),
          expect.stringContaining(token),
        );
      },
    );

    it.each(['header', 'search param'])(
      'does not log a rejected session token sent in the %s',
      async (source) => {
        // GIVEN
        const logFn = jest.fn();
        const shopify = shopifyApp(
          testConfig({logger: {log: logFn, level: LogSeverity.Debug}}),
        );

        // WHEN
        const {token} = await getJwt({nbf: Date.now() / 1000 + 60});
        const url = new URL(
          `${APP_URL}?embedded=1&shop=${TEST_SHOP}&host=${BASE64_HOST}`,
        );
        const headers = new Headers();
        if (source === 'header') {
          headers.set('Authorization', `Bearer ${token}`);
        } else {
          url.searchParams.set('id_token', token);
        }
        const response = await getThrownResponse(
          shopify.authenticate.admin,
          new Request(url, {headers}),
        );

        // THEN
        expect(response.status).toBe(source === 'header' ? 401 : 302);
        expect(logFn).toHaveBeenCalledWith(
          LogSeverity.Debug,
          expect.stringContaining('"nbf" claim timestamp check failed'),
        );
        expect(logFn).not.toHaveBeenCalledWith(
          expect.anything(),
          expect.stringContaining(token),
        );
      },
    );
  });
});
