import crypto from 'crypto';

import request from 'supertest';
import express from 'express';
import {ApiVersion, DeliveryMethod, LogSeverity} from '@shopify/shopify-api';

import {
  shopify,
  TEST_SHOP,
  TEST_WEBHOOK_ID,
  validWebhookHeaders,
} from '../../__tests__/test-helper';
import {process} from '../process';

describe('process', () => {
  const app = express();
  app.post('/webhooks', express.text({type: '*/*'}), async (req, res) => {
    await process({req, res, api: shopify.api, config: shopify.config});
  });

  const mockHandler = jest.fn();

  beforeEach(() => {
    shopify.api.webhooks.addHandlers({
      TEST_TOPIC: {
        deliveryMethod: DeliveryMethod.Http,
        callbackUrl: '/webhooks',
        callback: mockHandler,
      },
    });

    mockHandler.mockReset();
  });

  it('triggers the handler', async () => {
    const body = JSON.stringify({'test-body-received': true});

    await request(app)
      .post('/webhooks')
      .set(
        validWebhookHeaders(
          'TEST_TOPIC',
          body,
          shopify.api.config.apiSecretKey,
        ),
      )
      .send(body)
      .expect(200);

    expect(mockHandler).toHaveBeenCalledWith(
      'TEST_TOPIC',
      TEST_SHOP,
      body,
      TEST_WEBHOOK_ID,
      ApiVersion.July26,
      undefined,
    );

    expect(shopify.api.config.logger.log as jest.Mock).toHaveBeenCalledWith(
      LogSeverity.Info,
      expect.stringContaining('Webhook processed, returned status code 200'),
    );
  });

  it('fails gracefully if there is no handler', async () => {
    const body = JSON.stringify({'test-body-received': true});

    await request(app)
      .post('/webhooks')
      .set(
        validWebhookHeaders(
          'UNKNOWN_TOPIC',
          body,
          shopify.api.config.apiSecretKey,
        ),
      )
      .send(body)
      .expect(404);

    expect(shopify.api.config.logger.log as jest.Mock).toHaveBeenCalledWith(
      LogSeverity.Error,
      expect.stringContaining(
        'No HTTP webhooks registered for topic UNKNOWN_TOPIC',
      ),
    );
  });

  it('returns 401 on faulty webhook requests', async () => {
    const body = JSON.stringify({'test-body-received': true});

    const headers = {
      ...validWebhookHeaders(
        'TEST_TOPIC',
        body,
        shopify.api.config.apiSecretKey,
      ),
      'X-Shopify-Hmac-Sha256': 'invalid-hmac',
    };

    await request(app).post('/webhooks').set(headers).send(body).expect(401);

    expect(shopify.api.config.logger.log as jest.Mock).toHaveBeenCalledWith(
      LogSeverity.Error,
      expect.stringContaining('Could not validate request HMAC'),
    );
  });

  it('returns a 500 if the handler fails', async () => {
    mockHandler.mockRejectedValueOnce(new Error('test-error'));

    const body = JSON.stringify({'test-body-received': true});

    await request(app)
      .post('/webhooks')
      .set(
        validWebhookHeaders(
          'TEST_TOPIC',
          body,
          shopify.api.config.apiSecretKey,
        ),
      )
      .send(body)
      .expect(500);

    expect(mockHandler).toHaveBeenCalledWith(
      'TEST_TOPIC',
      TEST_SHOP,
      body,
      TEST_WEBHOOK_ID,
      ApiVersion.July26,
      undefined,
    );
    expect(shopify.api.config.logger.log as jest.Mock).toHaveBeenCalledWith(
      LogSeverity.Error,
      expect.stringContaining('test-error'),
    );
  });

  it('verifies and dispatches a valid RFC 9421 webhook and returns 401 on expired RFC 9421', async () => {
    const body = JSON.stringify({'test-body-received': true});
    const digest = `sha-256=:${crypto
      .createHash('sha256')
      .update(body)
      .digest('base64')}:`;
    const buildHeaders = (created: number, expires: number) => {
      const base: Record<string, string> = {
        'content-digest': digest,
        'content-type': 'application/json',
        'shopify-api-key': shopify.api.config.apiKey,
        'x-shopify-api-version': ApiVersion.July26,
        'x-shopify-shop-domain': TEST_SHOP,
        'x-shopify-topic': 'TEST_TOPIC',
        'x-shopify-webhook-id': TEST_WEBHOOK_ID,
      };
      const components = Object.keys(base).sort();
      const sigParams = `(${components
        .map((c) => `"${c}"`)
        .join(' ')});created=${created};expires=${expires};keyid="${
        shopify.api.config.apiKey
      }";alg="hmac-sha256";tag="shopify-webhook-v1"`;
      const sigBase = [
        ...components.map((c) => `"${c}": ${base[c]}`),
        `"@signature-params": ${sigParams}`,
      ].join('\n');
      const sigB64 = crypto
        .createHmac('sha256', shopify.api.config.apiSecretKey)
        .update(sigBase)
        .digest('base64');

      return {
        ...base,
        'Signature-Input': `shopify-webhook=${sigParams}`,
        Signature: `shopify-webhook=:${sigB64}:`,
      };
    };

    const now = Math.floor(Date.now() / 1000);
    await request(app)
      .post('/webhooks')
      .set(buildHeaders(now - 5, now + 295))
      .send(body)
      .expect(200);
    expect(mockHandler).toHaveBeenCalledTimes(1);

    mockHandler.mockReset();
    await request(app)
      .post('/webhooks')
      .set({
        ...validWebhookHeaders(
          'TEST_TOPIC',
          body,
          shopify.api.config.apiSecretKey,
        ),
        ...buildHeaders(now - 600, now - 300),
      })
      .send(body)
      .expect(401);
    expect(mockHandler).not.toHaveBeenCalled();
  });
});
