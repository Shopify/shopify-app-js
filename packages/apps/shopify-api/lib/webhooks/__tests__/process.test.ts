import request from 'supertest';

import {StatusCode} from '../../types';
import {InvalidWebhookError} from '../../error';
import {testConfig} from '../../__tests__/test-config';
import {Shopify, shopifyApi} from '../..';

import {HTTP_HANDLER, HTTP_HANDLER_WITHOUT_CALLBACK} from './handlers';
import {getTestExpressApp, headers, hmac, signRfc9421Webhook} from './utils';

interface TestResponseInterface {
  errorThrown: boolean;
  error?: Error;
  message?: string;
}

describe('shopify.webhooks.process', () => {
  const rawBody = '{"foo": "bar"}';

  let blockingWebhookHandlerCalled: boolean;
  async function blockingWebhookHandler(
    topic: string,
    shopDomain: string,
    body: string,
    webhookId: string,
  ): Promise<void> {
    await new Promise((resolve, reject) => {
      if (!topic || !shopDomain || !body || !webhookId) {
        reject(new Error('Missing webhook parameters'));
      }

      setTimeout(() => {
        blockingWebhookHandlerCalled = true;
        resolve(true);
      }, 10);
    });
  }

  beforeEach(async () => {
    blockingWebhookHandlerCalled = false;
  });

  it('handles the request when topic is already registered', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}))
      .send(rawBody)
      .expect(StatusCode.Ok);

    expect(response.body.data.errorThrown).toBeFalsy();
    expect(blockingWebhookHandlerCalled).toBeTruthy();
  });

  it('passes context to the handler callback', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );

    const testContext = {extra: 'data'};
    let receivedContext: any;

    const handler = {
      ...HTTP_HANDLER,
      callback: async (
        _topic: string,
        _shop: string,
        _body: string,
        _webhookId: string,
        _apiVersion: string,
        context: any,
      ) => {
        receivedContext = context;
      },
    };
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const app = getTestExpressApp();
    app.post('/webhooks', async (req, res) => {
      try {
        await shopify.webhooks.process({
          rawBody: (req as any).rawBody,
          rawRequest: req,
          rawResponse: res,
          context: testContext,
        });
        res.status(StatusCode.Ok).json({data: {errorThrown: false}});
      } catch {
        res
          .status(StatusCode.InternalServerError)
          .json({data: {errorThrown: true}});
      }
    });

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}))
      .send(rawBody)
      .expect(StatusCode.Ok);

    expect(response.body.data.errorThrown).toBeFalsy();
    expect(receivedContext).toEqual(testContext);
  });

  it('handles the request when a event topic is already registered', async () => {
    jest.useRealTimers();

    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({
      DOMAIN_SUB_DOMAIN_SOMETHING_HAPPENED: handler,
    });

    const response = await request(app)
      .post('/webhooks')
      .set(
        headers({
          hmac: hmac(shopify.config.apiSecretKey, rawBody),
          topic: 'domain.sub_domain.something_happened',
        }),
      )
      .send(rawBody)
      .expect(StatusCode.Ok);

    expect(response.body.data.errorThrown).toBeFalsy();
    expect(blockingWebhookHandlerCalled).toBeTruthy();
  });

  it('handles lower case headers', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(
        headers({
          hmac: hmac(shopify.config.apiSecretKey, rawBody),
          lowercase: true,
        }),
      )
      .send(rawBody)
      .expect(StatusCode.Ok);

    expect(response.body.data.errorThrown).toBeFalsy();
    expect(blockingWebhookHandlerCalled).toBeTruthy();
  });

  it('handles the request and returns Not Found when topic is not registered', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({NONSENSE_TOPIC: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}))
      .send(rawBody)
      .expect(StatusCode.NotFound);

    expect(response.body.data.errorThrown).toBeTruthy();
    expect(response.body.data.message).toContain('PRODUCTS_CREATE');
    expect(blockingWebhookHandlerCalled).toBeFalsy();
  });

  it('handles the request and returns Unauthorized when hmac does not match', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac('incorrect secret', rawBody)}))
      .send(rawBody)
      .expect(StatusCode.Unauthorized);

    expect(response.body.data.errorThrown).toBeTruthy();
    expect(blockingWebhookHandlerCalled).toBeFalsy();
  });

  it.each([' {"a":1}', 'not-json'])(
    'returns Unauthorized without calling the handler when the body is %p, which is not a JSON object',
    async (body) => {
      const shopify = shopifyApi(
        testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
      );
      const app = getTestApp(shopify);

      const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
      shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

      const response = await request(app)
        .post('/webhooks')
        .set(headers({hmac: hmac(shopify.config.apiSecretKey, body)}))
        .send(body)
        .expect(StatusCode.Unauthorized);

      expect(response.body.data.errorThrown).toBeTruthy();
      expect(blockingWebhookHandlerCalled).toBeFalsy();
    },
  );

  it('fails if the given body is empty', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers())
      .expect(StatusCode.BadRequest);

    expect(response.body.data.errorThrown).toBeTruthy();
    expect(blockingWebhookHandlerCalled).toBeFalsy();
  });

  it('fails if the any of the required headers are missing', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = {...HTTP_HANDLER, callback: blockingWebhookHandler};
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const emptyHeaders = [
      {apiVersion: ''},
      {domain: ''},
      {hmac: ''},
      {topic: ''},
      {webhookId: ''},
    ];

    for (const header of emptyHeaders) {
      const response = await request(app)
        .post('/webhooks')
        .set(
          headers({
            hmac: hmac(shopify.config.apiSecretKey, rawBody),
            ...header,
          }),
        )
        .send(rawBody)
        .expect(StatusCode.BadRequest);

      expect(response.body.data.errorThrown).toBeTruthy();
      expect(blockingWebhookHandlerCalled).toBeFalsy();
    }
  });

  it('catches handler errors but still responds', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const errorMessage = 'Oh no something went wrong!';

    const handler = {
      ...HTTP_HANDLER,
      callback: () => {
        throw new Error(errorMessage);
      },
    };
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}))
      .send(rawBody)
      .expect(StatusCode.InternalServerError);

    expect(response.body.data.errorThrown).toBeTruthy();
  });

  it('throws if the handler does not have a callback', async () => {
    const shopify = shopifyApi(
      testConfig({apiSecretKey: 'kitties are cute', isEmbeddedApp: true}),
    );
    const app = getTestApp(shopify);

    const handler = HTTP_HANDLER_WITHOUT_CALLBACK;
    shopify.webhooks.addHandlers({PRODUCTS_CREATE: handler});

    const response = await request(app)
      .post('/webhooks')
      .set(headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}))
      .send(rawBody)
      .expect(StatusCode.InternalServerError);

    expect(response.body.data.errorThrown).toBeTruthy();
  });

  describe('RFC 9421 (shopify-webhook-v1) verification', () => {
    it('verifies and dispatches a valid RFC 9421 Classic webhook without legacy HMAC', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'test-api-key',
          apiSecretKey: 'kitties are cute',
          isEmbeddedApp: true,
        }),
      );
      const app = getTestApp(shopify);
      shopify.webhooks.addHandlers({
        PRODUCTS_CREATE: {...HTTP_HANDLER, callback: blockingWebhookHandler},
      });

      const now = Math.floor(Date.now() / 1000);
      const reqHeaders = signRfc9421Webhook({
        secret: shopify.config.apiSecretKey,
        keyId: shopify.config.apiKey,
        body: rawBody,
        created: now - 5,
        expires: now + 295,
        headers: {
          'Content-Type': 'application/json',
          'Shopify-Api-Key': shopify.config.apiKey,
          'X-Shopify-Topic': 'products/create',
          'X-Shopify-Shop-Domain': 'shop1.myshopify.io',
          'X-Shopify-Api-Version': '2026-10',
          'X-Shopify-Webhook-Id': 'rfc9421-wh-1',
        },
      });

      const response = await request(app)
        .post('/webhooks')
        .set(reqHeaders)
        .send(rawBody)
        .expect(StatusCode.Ok);

      expect(response.body.data.errorThrown).toBeFalsy();
      expect(blockingWebhookHandlerCalled).toBeTruthy();
    });

    it('rejects an expired RFC 9421 webhook with 401 without calling the handler even when legacy HMAC is valid', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'test-api-key',
          apiSecretKey: 'kitties are cute',
          isEmbeddedApp: true,
        }),
      );
      const app = getTestApp(shopify);
      shopify.webhooks.addHandlers({
        PRODUCTS_CREATE: {...HTTP_HANDLER, callback: blockingWebhookHandler},
      });

      const now = Math.floor(Date.now() / 1000);
      const reqHeaders = signRfc9421Webhook({
        secret: shopify.config.apiSecretKey,
        keyId: shopify.config.apiKey,
        body: rawBody,
        created: now - 600,
        expires: now - 300,
        headers: {
          'Content-Type': 'application/json',
          'Shopify-Api-Key': shopify.config.apiKey,
          'X-Shopify-Topic': 'products/create',
          'X-Shopify-Shop-Domain': 'shop1.myshopify.io',
          'X-Shopify-Api-Version': '2026-10',
          'X-Shopify-Webhook-Id': 'rfc9421-wh-expired',
          'X-Shopify-Hmac-Sha256': hmac(shopify.config.apiSecretKey, rawBody),
        },
      });

      const response = await request(app)
        .post('/webhooks')
        .set(reqHeaders)
        .send(rawBody)
        .expect(StatusCode.Unauthorized);

      expect(response.body.data.errorThrown).toBeTruthy();
      expect(blockingWebhookHandlerCalled).toBeFalsy();
    });

    it('falls back to legacy HMAC and dispatches when only Web Bot Auth sig1 is present', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'test-api-key',
          apiSecretKey: 'kitties are cute',
          isEmbeddedApp: true,
        }),
      );
      const app = getTestApp(shopify);
      shopify.webhooks.addHandlers({
        PRODUCTS_CREATE: {...HTTP_HANDLER, callback: blockingWebhookHandler},
      });

      const now = Math.floor(Date.now() / 1000);
      const response = await request(app)
        .post('/webhooks')
        .set({
          ...headers({hmac: hmac(shopify.config.apiSecretKey, rawBody)}),
          'Signature-Input': `sig1=("@method" "@target-uri");created=${now};expires=${
            now + 300
          };keyid="wba-key";tag="web-bot-auth"`,
          Signature: 'sig1=:AAAA:',
        })
        .send(rawBody)
        .expect(StatusCode.Ok);

      expect(response.body.data.errorThrown).toBeFalsy();
      expect(blockingWebhookHandlerCalled).toBeTruthy();
    });
  });
});

function getTestApp(shopify: Shopify) {
  const app = getTestExpressApp();
  app.post('/webhooks', async (req, res) => {
    const data: TestResponseInterface = {
      errorThrown: false,
    };
    let statusCode = StatusCode.Ok;
    try {
      await shopify.webhooks.process({
        rawBody: (req as any).rawBody,
        rawRequest: req,
        rawResponse: res,
      });
    } catch (error) {
      data.errorThrown = true;
      data.error = error;
      data.message = error.message;
      expect(error).toBeInstanceOf(InvalidWebhookError);
      statusCode = error.response.statusCode;
    }
    res.status(statusCode).json({data});
  });

  return app;
}
