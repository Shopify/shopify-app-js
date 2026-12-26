import crypto from 'crypto';

import {testConfig} from '../../__tests__/test-config';
import {AuthQuery} from '../../auth/oauth/types';
import * as ShopifyErrors from '../../error';
import {HMACSignator, getCurrentTimeInSec} from '../hmac-validator';
import {shopifyApi} from '../..';

describe('validateHmac', () => {
  describe.each([[undefined], ['admin' as HMACSignator]])(
    'when signator is "%p"',
    (signator) => {
      const options = signator && {signator};
      const queryParams = {
        code: 'some code goes here',
        shop: 'the shop URL',
        state: 'some nonce passed from auth',
        timestamp: String(getCurrentTimeInSec() - 60),
      };

      test('returns true when timestamp and hmac is correct', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        const queryString = `code=some%20code%20goes%20here&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${queryParams.timestamp}`;
        const query = {
          ...queryParams,
          hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
        };

        const validateHmac = shopify.utils.validateHmac;
        await expect(validateHmac(query, options)).resolves.toBe(true);
      });

      test('returns false when the hmac does not match', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        const badQuery: AuthQuery = {
          ...queryParams,
          hmac: 'incorrect_hmac_string',
        };

        const validateHmac = shopify.utils.validateHmac;
        await expect(validateHmac(badQuery, options)).resolves.toBe(false);
      });

      test('queries with extra keys include those extra keys in hmac querystring', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        // NB: keys are listed alphabetically
        const queryString = `code=some%20code%20goes%20here&foo=bar&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${queryParams.timestamp}`;

        const query = {
          ...queryParams,
          foo: 'bar',
          hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
        };

        await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
          true,
        );
      });

      test('spaces in param values are percent-encoded (%20), not plus-encoded', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        const timestamp = String(getCurrentTimeInSec() - 60);
        const queryWithSpaces = {
          custom: 'hello world',
          shop: 'myshop.myshopify.com',
          timestamp,
        };

        // Shopify signs with %20, not +
        const queryString = `custom=hello%20world&shop=myshop.myshopify.com&timestamp=${timestamp}`;
        const query = {
          ...queryWithSpaces,
          hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
        };

        await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
          true,
        );
      });

      test('throws InvalidHmacError when there is no hmac key', async () => {
        const shopify = shopifyApi(testConfig());

        const noHmacQuery = {
          ...queryParams,
        };

        await expect(
          shopify.utils.validateHmac(noHmacQuery, options),
        ).rejects.toBeInstanceOf(ShopifyErrors.InvalidHmacError);
      });

      test('throws InvalidHmacError when timestamp is older than 0 seconds', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        const timestamp = String(getCurrentTimeInSec() - 91);
        const queryString = `code=some%20code%20goes%20here&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${timestamp}`;
        const query = {
          ...queryParams,
          timestamp,
          hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
        };

        const validateHmac = shopify.utils.validateHmac;
        await expect(validateHmac(query, options)).rejects.toBeInstanceOf(
          ShopifyErrors.InvalidHmacError,
        );
      });

      test('throws InvalidHmacError when timestamp is more than 90 seconds in the future', async () => {
        const shopify = shopifyApi(
          testConfig({apiSecretKey: 'my super secret key'}),
        );

        const timestamp = String(getCurrentTimeInSec() + 91);
        const queryString = `code=some%20code%20goes%20here&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${timestamp}`;
        const query = {
          ...queryParams,
          timestamp,
          hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
        };

        const validateHmac = shopify.utils.validateHmac;
        await expect(validateHmac(query, options)).rejects.toBeInstanceOf(
          ShopifyErrors.InvalidHmacError,
        );
      });
    },
  );

  describe('when signator is "appProxy"', () => {
    const options = {signator: 'appProxy' as HMACSignator};
    const queryParams = {
      shop: 'the-shop.myshopify.com',
      logged_in_customer_id: '1',
      path_prefix: '/apps/my_app',
      timestamp: String(getCurrentTimeInSec() - 60),
    };

    test('returns true when timestamp and hmac is correct', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );

      const queryString = `logged_in_customer_id=1path_prefix=/apps/my_appshop=the-shop.myshopify.comtimestamp=${queryParams.timestamp}`;
      const query = {
        ...queryParams,
        signature: createHmacSignature(
          queryString,
          shopify.config.apiSecretKey,
        ),
      };

      const validateHmac = shopify.utils.validateHmac;
      await expect(validateHmac(query, options)).resolves.toBe(true);
    });

    test('returns false when the hmac does not match', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );

      const badQuery: AuthQuery = {
        ...queryParams,
        signature: 'incorrect_hmac_string',
      };

      const validateHmac = shopify.utils.validateHmac;
      await expect(validateHmac(badQuery, options)).resolves.toBe(false);
    });

    test('queries with extra keys include those extra keys in hmac querystring', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );

      // NB: keys are listed alphabetically
      const queryString = `foo=barlogged_in_customer_id=1path_prefix=/apps/my_appshop=the-shop.myshopify.comtimestamp=${queryParams.timestamp}`;
      const query = {
        ...queryParams,
        foo: 'bar',
        signature: createHmacSignature(
          queryString,
          shopify.config.apiSecretKey,
        ),
      };

      await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
        true,
      );
    });

    test('accepts URLSearchParams and preserves repeated application params', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );
      const query = new URLSearchParams(queryParams);
      query.append('consentGiven', 'true');
      query.append('consentGiven', 'false');
      query.set(
        'signature',
        createHmacSignature(
          `consentGiven=true,falselogged_in_customer_id=1path_prefix=/apps/my_appshop=the-shop.myshopify.comtimestamp=${queryParams.timestamp}`,
          shopify.config.apiSecretKey,
        ),
      );

      await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
        true,
      );
    });

    test.each(['hmac', 'shop', 'signature', 'timestamp'])(
      'rejects a repeated security param: %s',
      async (param) => {
        const shopify = shopifyApi(testConfig());
        const query = new URLSearchParams({
          ...queryParams,
          hmac: 'unused',
          signature: 'unused',
        });
        query.append(param, 'duplicate');

        await expect(
          shopify.utils.validateHmac(query, options),
        ).rejects.toThrow(
          `Query parameter "${param}" must not appear more than once.`,
        );
      },
    );

    test('throw InvalidHmacError when there is no signature key', async () => {
      const shopify = shopifyApi(testConfig());

      const noSignatureQuery = {
        ...queryParams,
      };

      await expect(
        shopify.utils.validateHmac(noSignatureQuery, options),
      ).rejects.toBeInstanceOf(ShopifyErrors.InvalidHmacError);
    });

    test('throws InvalidHmacError when timestamp is older than 90 seconds', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );

      const timestamp = String(getCurrentTimeInSec() - 91);
      const queryString = `code=some%20code%20goes%20here&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${timestamp}`;
      const query = {
        ...queryParams,
        timestamp,
        signature: createHmacSignature(
          queryString,
          shopify.config.apiSecretKey,
        ),
      };

      const validateHmac = shopify.utils.validateHmac;
      await expect(validateHmac(query, options)).rejects.toBeInstanceOf(
        ShopifyErrors.InvalidHmacError,
      );
    });

    test('throws InvalidHmacError when timestamp is more than 90 seconds in the future', async () => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'my super secret key'}),
      );

      const timestamp = String(getCurrentTimeInSec() + 91);
      const queryString = `code=some%20code%20goes%20here&shop=the%20shop%20URL&state=some%20nonce%20passed%20from%20auth&timestamp=${timestamp}`;
      const query = {
        ...queryParams,
        timestamp,
        hmac: createHmacSignature(queryString, shopify.config.apiSecretKey),
      };

      const validateHmac = shopify.utils.validateHmac;
      await expect(validateHmac(query, options)).rejects.toBeInstanceOf(
        ShopifyErrors.InvalidHmacError,
      );
    });
  });
});

describe('App Proxy HMAC hardening', () => {
  const SECRET = 'my super secret key';
  const options = {signator: 'appProxy' as HMACSignator};

  test.each([
    ['missing', undefined],
    ['NaN', 'not-a-number'],
    ['Infinity', 'Infinity'],
    ['-Infinity', '-Infinity'],
    ['non-integer', '123.45'],
    ['empty', ''],
  ])('rejects a %s timestamp', async (_label, timestamp) => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const query: Record<string, string> = {
      shop: 'shop.myshopify.com',
      foo: 'bar',
      signature: 'unused',
    };
    if (timestamp !== undefined) {
      query.timestamp = timestamp;
    }

    await expect(
      shopify.utils.validateHmac(query, options),
    ).rejects.toBeInstanceOf(ShopifyErrors.InvalidHmacError);
  });

  test('rejects a plain object with a null timestamp', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const query: Record<string, unknown> = {
      shop: 'shop.myshopify.com',
      timestamp: null,
      signature: 'unused',
    };

    await expect(
      shopify.utils.validateHmac(query as any, options),
    ).rejects.toBeInstanceOf(ShopifyErrors.InvalidHmacError);
  });

  test('rejects an array-valued timestamp on the admin signator', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const query: Record<string, unknown> = {
      shop: 'shop.myshopify.com',
      timestamp: ['1700000000', '1700000001'],
      hmac: 'unused',
    };

    await expect(
      shopify.utils.validateHmac(query as any, {
        signator: 'admin' as HMACSignator,
      }),
    ).rejects.toBeInstanceOf(ShopifyErrors.InvalidHmacError);
  });

  test.each(['hmac', 'shop', 'signature', 'timestamp'])(
    'rejects a plain object with an array-valued %s',
    async (param) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const query: Record<string, unknown> = {
        shop: 'shop.myshopify.com',
        timestamp: String(getCurrentTimeInSec() - 30),
        signature: 'unused',
      };
      query[param] = ['first-value', 'second-value'];

      await expect(
        shopify.utils.validateHmac(query as any, options),
      ).rejects.toThrow('must not appear more than once');
    },
  );

  test.each(['logged_in_customer_id', 'path_prefix'])(
    'rejects a repeated %s',
    async (param) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const params = {
        shop: 'shop.myshopify.com',
        timestamp: String(getCurrentTimeInSec() - 30),
        signature: 'unused',
      };
      const searchParams = new URLSearchParams(params);
      searchParams.append(param, 'first-value');
      searchParams.append(param, 'second-value');
      const plainObject = {...params, [param]: ['first-value', 'second-value']};

      for (const query of [searchParams, plainObject as any]) {
        await expect(
          shopify.utils.validateHmac(query, options),
        ).rejects.toThrow(
          `Query parameter "${param}" must not appear more than once.`,
        );
      }
    },
  );

  // Each row is a string that Shopify signed for one request, and a different
  // query that joins into the same string.
  test.each([
    [
      'a shop inside the value of another param',
      (timestamp: string) =>
        `logged_in_customer_id=path_prefix=/apps/pr=1shop=victim.myshopify.comshopz=shop=attacker.myshopify.comtimestamp=${timestamp}`,
      {
        logged_in_customer_id: '',
        path_prefix: '/apps/p',
        r: '1',
        shop: 'victim.myshopify.com',
        shopz: 'shop=attacker.myshopify.com',
      },
    ],
    [
      'a customer ID inside the value of another param',
      (timestamp: string) =>
        `a=1logged_in_customer_id=42m=logged_in_customer_id=path_prefix=/apps/pshop=shop.myshopify.comtimestamp=${timestamp}`,
      {
        a: '1',
        logged_in_customer_id: '42',
        m: 'logged_in_customer_id=',
        path_prefix: '/apps/p',
        shop: 'shop.myshopify.com',
      },
    ],
    [
      'a shop param name split across two params',
      (timestamp: string) =>
        `a=1logged_in_customer_id=path_prefix=/apps/pshop=attacker.myshopify.comshopz=shop=victim.myshopify.comtimestamp=${timestamp}`,
      {
        a: '1logged_in_customer_i',
        d: 'pat',
        h_prefix: '/apps/psho',
        p: 'attacker.myshopify.comshopz=',
        shop: 'victim.myshopify.com',
      },
    ],
    [
      'a customer ID param name split across two params',
      (timestamp: string) =>
        `a=1logged_in_customer_id=m=logged_in_customer_id=42path_prefix=/apps/pshop=shop.myshopify.comtimestamp=${timestamp}`,
      {
        a: '1logged_in_customer_i',
        d: 'm=',
        logged_in_customer_id: '42',
        path_prefix: '/apps/p',
        shop: 'shop.myshopify.com',
      },
    ],
    [
      'a customer ID param name split across two params, with no customer ID param',
      (timestamp: string) =>
        `a=1logged_in_customer_id=42path_prefix=/apps/pshop=shop.myshopify.comtimestamp=${timestamp}`,
      {
        a: '1logged_in_customer_i',
        d: '42',
        path_prefix: '/apps/p',
        shop: 'shop.myshopify.com',
      },
    ],
  ])(
    'rejects a query that can be read in more than one way: %s',
    async (_label, signedString, params) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const timestamp = String(getCurrentTimeInSec() - 30);
      const query = new URLSearchParams({
        ...params,
        timestamp,
        signature: createHmacSignature(signedString(timestamp), SECRET),
      });

      await expect(shopify.utils.validateHmac(query, options)).rejects.toThrow(
        'is ambiguous.',
      );
    },
  );

  // Each row is a string that Shopify signed for one request, and a different
  // query that joins into the same string by moving the end of a value.
  test.each([
    [
      'a shop that takes the start of the next param name',
      'Query parameter "shop" is not a valid shop domain.',
      (timestamp: string) =>
        `logged_in_customer_id=path_prefix=/apps/pshop=attacker.myshopify.comsshop2=1timestamp=${timestamp}`,
      {
        logged_in_customer_id: '',
        path_prefix: '/apps/p',
        shop: 'attacker.myshopify.coms',
        shop2: '1',
      },
    ],
    [
      'a shop that is cut short',
      'Query parameter "shop" is not a valid shop domain.',
      (timestamp: string) =>
        `logged_in_customer_id=path_prefix=/apps/pshop=foostore.myshopify.comsz=1timestamp=${timestamp}`,
      {
        logged_in_customer_id: '',
        path_prefix: '/apps/p',
        shop: 'foo',
        'store.myshopify.comsz': '1',
      },
    ],
    [
      'a shop that takes in the next param',
      'Query parameter "shop" is not a valid shop domain.',
      (timestamp: string) =>
        `logged_in_customer_id=path_prefix=/apps/pshop=attacker.myshopify.comshp=@victim.myshopify.comtimestamp=${timestamp}`,
      {
        logged_in_customer_id: '',
        path_prefix: '/apps/p',
        shop: 'attacker.myshopify.comshp=@victim.myshopify.com',
      },
    ],
    [
      'a customer ID that takes in the next param',
      'Query parameter "logged_in_customer_id" is not a customer ID.',
      (timestamp: string) =>
        `logged_in_customer_id=m=42path_prefix=/apps/pshop=shop.myshopify.comtimestamp=${timestamp}`,
      {
        logged_in_customer_id: 'm=42',
        path_prefix: '/apps/p',
        shop: 'shop.myshopify.com',
      },
    ],
  ])(
    'rejects a query with %s',
    async (_label, message, signedString, params) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const timestamp = String(getCurrentTimeInSec() - 30);
      const query = new URLSearchParams({
        ...params,
        timestamp,
        signature: createHmacSignature(signedString(timestamp), SECRET),
      });

      await expect(shopify.utils.validateHmac(query, options)).rejects.toThrow(
        message,
      );
    },
  );

  test.each(['shop.myshopify.com/', 'admin.shopify.com/store/shop'])(
    'rejects %s as the shop',
    async (shop) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const timestamp = String(getCurrentTimeInSec() - 30);
      const canonical = `logged_in_customer_id=path_prefix=/apps/my_appshop=${shop}timestamp=${timestamp}`;
      const query = new URLSearchParams({
        logged_in_customer_id: '',
        path_prefix: '/apps/my_app',
        shop,
        timestamp,
        signature: createHmacSignature(canonical, SECRET),
      });

      await expect(shopify.utils.validateHmac(query, options)).rejects.toThrow(
        'Query parameter "shop" is not a valid shop domain.',
      );
    },
  );

  test('authenticates a request from a customer who is not logged in', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const timestamp = String(getCurrentTimeInSec() - 30);
    const canonical = `logged_in_customer_id=path_prefix=/apps/my_appshop=shop.myshopify.comtimestamp=${timestamp}`;
    const query = new URLSearchParams({
      logged_in_customer_id: '',
      path_prefix: '/apps/my_app',
      shop: 'shop.myshopify.com',
      timestamp,
      signature: createHmacSignature(canonical, SECRET),
    });

    await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
      true,
    );
  });

  test('authenticates an application param whose name starts with the name of a Shopify param', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const timestamp = String(getCurrentTimeInSec() - 30);
    const canonical = `logged_in_customer_id=1path_prefix=/apps/my_appshop=shop.myshopify.comshop_id=5timestamp=${timestamp}`;
    const query = new URLSearchParams({
      logged_in_customer_id: '1',
      path_prefix: '/apps/my_app',
      shop: 'shop.myshopify.com',
      shop_id: '5',
      timestamp,
      signature: createHmacSignature(canonical, SECRET),
    });

    await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
      true,
    );
  });

  test.each([
    ['a name that starts with an upper-case letter', {Page: '2'}],
    ['a name that extends another name with a digit', {tag: 'a', tag2: 'b'}],
  ])(
    'authenticates an App Proxy request with %s',
    async (_description, appParams) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const params: Record<string, string> = {
        logged_in_customer_id: '',
        path_prefix: '/apps/my_app',
        shop: 'shop.myshopify.com',
        timestamp: String(getCurrentTimeInSec() - 30),
        ...appParams,
      };
      // Shopify signs the `key=value` pairs sorted by character code.
      const canonical = Object.entries(params)
        .map(([key, value]) => `${key}=${value}`)
        .sort()
        .join('');
      const query = new URLSearchParams({
        ...params,
        signature: createHmacSignature(canonical, SECRET),
      });

      await expect(
        shopify.utils.validateHmac(query, {signator: 'appProxy'}),
      ).resolves.toBe(true);
    },
  );

  test.each(['customer_timestamp', 'myshop', 'workshop', 'z_path_prefix'])(
    'authenticates an application param named %s',
    async (name) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const params: Record<string, string> = {
        logged_in_customer_id: '',
        path_prefix: '/apps/my_app',
        shop: 'shop.myshopify.com',
        timestamp: String(getCurrentTimeInSec() - 30),
        [name]: '1',
      };
      const canonical = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join('');
      const query = new URLSearchParams({
        ...params,
        signature: createHmacSignature(canonical, SECRET),
      });

      await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
        true,
      );
    },
  );

  test.each(['start_timestamp', 'pet_shop', 'm_path_prefix'])(
    'rejects an application param named %s, which sorts where it could be read as a Shopify param',
    async (name) => {
      const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

      const params: Record<string, string> = {
        logged_in_customer_id: '',
        path_prefix: '/apps/my_app',
        shop: 'shop.myshopify.com',
        timestamp: String(getCurrentTimeInSec() - 30),
        [name]: '1',
      };
      const canonical = Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join('');
      const query = new URLSearchParams({
        ...params,
        signature: createHmacSignature(canonical, SECRET),
      });

      await expect(shopify.utils.validateHmac(query, options)).rejects.toThrow(
        'is ambiguous.',
      );
    },
  );

  test('authenticates a legitimate single-valued App Proxy request', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const timestamp = String(getCurrentTimeInSec() - 30);
    const query: Record<string, string> = {
      shop: 'shop.myshopify.com',
      timestamp,
    };
    const canonical = `shop=shop.myshopify.comtimestamp=${timestamp}`;
    query.signature = createHmacSignature(canonical, SECRET);

    await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
      true,
    );
  });

  test('authenticates a plain object with a repeated application param', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const timestamp = String(getCurrentTimeInSec() - 30);
    const query: Record<string, unknown> = {
      shop: 'shop.myshopify.com',
      timestamp,
      extra: ['first', 'second'],
    };
    const canonical = `extra=first,secondshop=shop.myshopify.comtimestamp=${timestamp}`;
    query.signature = createHmacSignature(canonical, SECRET);

    await expect(
      shopify.utils.validateHmac(query as any, options),
    ).resolves.toBe(true);
  });

  test('authenticates a legitimate URLSearchParams App Proxy request', async () => {
    const shopify = shopifyApi(testConfig({apiSecretKey: SECRET}));

    const timestamp = String(getCurrentTimeInSec() - 30);
    const canonical = `shop=shop.myshopify.comtimestamp=${timestamp}`;
    const query = new URLSearchParams({
      shop: 'shop.myshopify.com',
      timestamp,
      signature: createHmacSignature(canonical, SECRET),
    });

    await expect(shopify.utils.validateHmac(query, options)).resolves.toBe(
      true,
    );
  });
});

function createHmacSignature(queryString: string, apiSecretKey: string) {
  return crypto
    .createHmac('sha256', apiSecretKey)
    .update(queryString)
    .digest('hex');
}
