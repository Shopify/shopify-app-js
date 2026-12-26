import crypto from 'crypto';

import request from 'supertest';

import {fromBase64} from '../../../runtime/crypto';
import {Shopify, shopifyApi} from '../..';
import {testConfig} from '../../__tests__/test-config';
import {
  DEFAULT_CLOCK_SKEW_SEC,
  inspectShopifyWebhookSignature,
  parseDictionary,
  verifyContentDigest,
  verifyShopifyWebhookSignature,
} from '../rfc9421';
import {WebhookValidationErrorReason} from '../types';

import {getTestExpressApp, hmac, signRfc9421Webhook} from './utils';

interface WireVector {
  name: string;
  destination: string;
  webhook_id: string;
  secret: string;
  body: string;
  created: number;
  expires: number;
  headers: Record<string, string>;
  expected_keyid: string;
  expected_content_digest: string;
  expected_signature_base: string;
  expected_signature_input: string;
  expected_signature: string;
  expected_signature_agent?: string;
}

// Reference wire test vectors for shopify-webhook-v1
const WIRE_VECTORS: WireVector[] = [
  {
    name: 'app classic https',
    destination: 'https://app.example/webhooks/orders',
    webhook_id: 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043',
    secret: 'example-app-secret-not-a-real-one',
    body: '{"id":1,"note":"plain"}',
    created: 1791396000,
    expires: 1791396300,
    headers: {
      'Content-Type': 'application/json',
      'Shopify-Api-Key': 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'X-Shopify-Api-Version': '2026-10',
      'X-Shopify-Event-Id': '98880550-7158-44d4-b7cd-2c97c8a091b5',
      'X-Shopify-Hmac-SHA256': 'legacy-unchanged',
      'X-Shopify-Order-Id': '820982911946154508',
      'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
      'X-Shopify-Test': 'false',
      'X-Shopify-Topic': 'orders/create',
      'X-Shopify-Triggered-At': '2026-10-07T18:00:00.000000Z',
      'X-Shopify-Webhook-Id': 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043',
    },
    expected_keyid: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    expected_content_digest:
      'sha-256=:s/DbgoArKUMK4isL/w8x/L3vBtxsOMCcyTbmgzCH2vM=:',
    expected_signature_base:
      '"content-digest": sha-256=:s/DbgoArKUMK4isL/w8x/L3vBtxsOMCcyTbmgzCH2vM=:\n"content-type": application/json\n"shopify-api-key": aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n"x-shopify-api-version": 2026-10\n"x-shopify-event-id": 98880550-7158-44d4-b7cd-2c97c8a091b5\n"x-shopify-shop-domain": snowdevil.myshopify.com\n"x-shopify-test": false\n"x-shopify-topic": orders/create\n"x-shopify-triggered-at": 2026-10-07T18:00:00.000000Z\n"x-shopify-webhook-id": b54557e4-bdd9-4b37-8a5f-bf7d70bcd043\n"@signature-params": ("content-digest" "content-type" "shopify-api-key" "x-shopify-api-version" "x-shopify-event-id" "x-shopify-shop-domain" "x-shopify-test" "x-shopify-topic" "x-shopify-triggered-at" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature_input:
      'shopify-webhook=("content-digest" "content-type" "shopify-api-key" "x-shopify-api-version" "x-shopify-event-id" "x-shopify-shop-domain" "x-shopify-test" "x-shopify-topic" "x-shopify-triggered-at" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature:
      'shopify-webhook=:P8W7fwQh8TbPBO6dT5kXTqcsYPUuK3KHJ5xOKveRzSQ=:',
  },
  {
    name: 'app nge https',
    destination: 'https://events.example/webhooks',
    webhook_id: '0195c8e0-7d14-7a31-9f61-5c4d3e2b1a00',
    secret: 'example-nge-secret-not-a-real-one',
    body: '{"product":{"id":42}}',
    created: 1791396000,
    expires: 1791396300,
    headers: {
      'Content-Type': 'application/json',
      'Shopify-Action': 'update',
      'Shopify-Api-Key': 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      'Shopify-Api-Version': '2026-10',
      'Shopify-Handle': 'product-updates',
      'Shopify-Hmac-SHA256': 'legacy-nge-unchanged',
      'Shopify-Shop-Domain': 'snowdevil.myshopify.com',
      'Shopify-Shop-Id': '548380009',
      'Shopify-Topic': 'Product',
      'Shopify-Triggered-At': '2026-10-07T18:00:00.000000Z',
      'Shopify-Webhook-Id': '0195c8e0-7d14-7a31-9f61-5c4d3e2b1a00',
    },
    expected_keyid: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    expected_content_digest:
      'sha-256=:krXBzhdCAII2ZEOt5mAkZEEr4Jwx93wNJEwKu7ynJ5U=:',
    expected_signature_base:
      '"content-digest": sha-256=:krXBzhdCAII2ZEOt5mAkZEEr4Jwx93wNJEwKu7ynJ5U=:\n"content-type": application/json\n"shopify-action": update\n"shopify-api-key": bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\n"shopify-api-version": 2026-10\n"shopify-handle": product-updates\n"shopify-shop-domain": snowdevil.myshopify.com\n"shopify-shop-id": 548380009\n"shopify-topic": Product\n"shopify-triggered-at": 2026-10-07T18:00:00.000000Z\n"shopify-webhook-id": 0195c8e0-7d14-7a31-9f61-5c4d3e2b1a00\n"@signature-params": ("content-digest" "content-type" "shopify-action" "shopify-api-key" "shopify-api-version" "shopify-handle" "shopify-shop-domain" "shopify-shop-id" "shopify-topic" "shopify-triggered-at" "shopify-webhook-id");created=1791396000;expires=1791396300;keyid="bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature_input:
      'shopify-webhook=("content-digest" "content-type" "shopify-action" "shopify-api-key" "shopify-api-version" "shopify-handle" "shopify-shop-domain" "shopify-shop-id" "shopify-topic" "shopify-triggered-at" "shopify-webhook-id");created=1791396000;expires=1791396300;keyid="bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature:
      'shopify-webhook=:8n+Jkh+Hs0AN4mk6Q9HBBmIKUeEYcthsrG/iqL+3RM0=:',
  },
  {
    name: 'shop admin https',
    destination: 'https://merchant.example/admin-hook',
    webhook_id: '7a21c0f8-4e6b-4b11-9d2a-8c3e1f5b6a7d',
    secret: 'example-shop-secret-not-a-real-one',
    body: '{"order_id":99}',
    created: 1791396000,
    expires: 1791396300,
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Hmac-SHA256': 'legacy-shop-unchanged',
      'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
      'X-Shopify-Topic': 'orders/paid',
      'X-Shopify-Webhook-Id': '7a21c0f8-4e6b-4b11-9d2a-8c3e1f5b6a7d',
    },
    expected_keyid: 'shop:snowdevil.myshopify.com',
    expected_content_digest:
      'sha-256=:bahgfQ5pyQzifMvL6kCylKEqbho9Ig8LNtANi/EdXF0=:',
    expected_signature_base:
      '"content-digest": sha-256=:bahgfQ5pyQzifMvL6kCylKEqbho9Ig8LNtANi/EdXF0=:\n"content-type": application/json\n"x-shopify-shop-domain": snowdevil.myshopify.com\n"x-shopify-topic": orders/paid\n"x-shopify-webhook-id": 7a21c0f8-4e6b-4b11-9d2a-8c3e1f5b6a7d\n"@signature-params": ("content-digest" "content-type" "x-shopify-shop-domain" "x-shopify-topic" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="shop:snowdevil.myshopify.com";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature_input:
      'shopify-webhook=("content-digest" "content-type" "x-shopify-shop-domain" "x-shopify-topic" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="shop:snowdevil.myshopify.com";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature:
      'shopify-webhook=:SBP2d2ihtSiOdpjUtnNRDMox0Kfxbyv52TKJJGJS9S8=:',
  },
  {
    name: 'direct custom secret http empty body',
    destination: 'http://legacy.example:8080/hook',
    webhook_id: 'evt_http_default_1',
    secret: 'hush',
    body: '',
    created: 1791396000,
    expires: 1791396300,
    headers: {
      'X-Shopify-Hmac-SHA256': 'legacy-http-unchanged',
      'X-Shopify-Webhook-Id': 'evt_http_default_1',
    },
    expected_keyid: 'default',
    expected_content_digest:
      'sha-256=:47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=:',
    expected_signature_base:
      '"content-digest": sha-256=:47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=:\n"x-shopify-webhook-id": evt_http_default_1\n"@signature-params": ("content-digest" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="default";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature_input:
      'shopify-webhook=("content-digest" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="default";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature:
      'shopify-webhook=:wMvn+eKNpq5orTfs1zSNxQx1je9/aOZyybBQabu8Keo=:',
  },
  {
    name: 'app classic https composed with wba sig1',
    destination: 'https://app.example/webhooks/orders',
    webhook_id: 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043',
    secret: 'example-app-secret-not-a-real-one',
    body: '{"id":1,"note":"plain"}',
    created: 1791396000,
    expires: 1791396300,
    headers: {
      'Content-Type': 'application/json',
      'Shopify-Api-Key': 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'X-Shopify-Api-Version': '2026-10',
      'X-Shopify-Event-Id': '98880550-7158-44d4-b7cd-2c97c8a091b5',
      'X-Shopify-Hmac-SHA256': 'legacy-unchanged',
      'X-Shopify-Order-Id': '820982911946154508',
      'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
      'X-Shopify-Test': 'false',
      'X-Shopify-Topic': 'orders/create',
      'X-Shopify-Triggered-At': '2026-10-07T18:00:00.000000Z',
      'X-Shopify-Webhook-Id': 'b54557e4-bdd9-4b37-8a5f-bf7d70bcd043',
    },
    expected_keyid: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    expected_content_digest:
      'sha-256=:s/DbgoArKUMK4isL/w8x/L3vBtxsOMCcyTbmgzCH2vM=:',
    expected_signature_base:
      '"content-digest": sha-256=:s/DbgoArKUMK4isL/w8x/L3vBtxsOMCcyTbmgzCH2vM=:\n"content-type": application/json\n"shopify-api-key": aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n"x-shopify-api-version": 2026-10\n"x-shopify-event-id": 98880550-7158-44d4-b7cd-2c97c8a091b5\n"x-shopify-shop-domain": snowdevil.myshopify.com\n"x-shopify-test": false\n"x-shopify-topic": orders/create\n"x-shopify-triggered-at": 2026-10-07T18:00:00.000000Z\n"x-shopify-webhook-id": b54557e4-bdd9-4b37-8a5f-bf7d70bcd043\n"@signature-params": ("content-digest" "content-type" "shopify-api-key" "x-shopify-api-version" "x-shopify-event-id" "x-shopify-shop-domain" "x-shopify-test" "x-shopify-topic" "x-shopify-triggered-at" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";alg="hmac-sha256";tag="shopify-webhook-v1"',
    expected_signature_agent:
      'sig1="https://webhooks.example.com/.well-known/http-message-signatures-directory"',
    expected_signature_input:
      'shopify-webhook=("content-digest" "content-type" "shopify-api-key" "x-shopify-api-version" "x-shopify-event-id" "x-shopify-shop-domain" "x-shopify-test" "x-shopify-topic" "x-shopify-triggered-at" "x-shopify-webhook-id");created=1791396000;expires=1791396300;keyid="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";alg="hmac-sha256";tag="shopify-webhook-v1", sig1=("@method" "@target-uri" "content-digest" "content-type" "signature-agent";key="sig1" "x-shopify-webhook-id" "x-shopify-shop-domain" "x-shopify-topic" "shopify-api-key");created=1791396000;expires=1791396300;keyid="kPrK_qmxVWaYVA9wwBF6Iuo3vVzz7TxHCTwXBygrS4k";tag="web-bot-auth"',
    expected_signature:
      'shopify-webhook=:P8W7fwQh8TbPBO6dT5kXTqcsYPUuK3KHJ5xOKveRzSQ=:, sig1=:7DkSR5hEn+OkSP8oz3VRGErdVFQ+116tkC1K/B1izELjTexvIHqUDoZw4Jc25C2J4heFz1gewkLd5ykwJG6OAw==:',
  },
];

function getTestApp(shopify: Shopify, validateKeyId?: string) {
  const app = getTestExpressApp();
  app.post('/webhooks', async (req, res) => {
    res.status(200).json({
      data: await shopify.webhooks.validate({
        rawBody: (req as any).rawBody,
        rawRequest: req,
        rawResponse: res,
        ...(validateKeyId !== undefined ? {keyId: validateKeyId} : {}),
      }),
    });
  });
  app.post('/proxy/v2/webhooks', async (req, res) => {
    res.status(200).json({
      data: await shopify.webhooks.validate({
        rawBody: (req as any).rawBody,
        rawRequest: req,
        rawResponse: res,
      }),
    });
  });

  return app;
}

describe('RFC 9421 webhook signature verification (shopify-webhook-v1)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Captain Hook authoritative wire vectors', () => {
    it.each(WIRE_VECTORS)(
      'verifies wire vector: $name',
      async (vector: WireVector) => {
        const requestHeaders: Record<string, string> = {
          ...vector.headers,
          'Content-Digest': vector.expected_content_digest,
          'Signature-Input': vector.expected_signature_input,
          Signature: vector.expected_signature,
          ...(vector.expected_signature_agent
            ? {'Signature-Agent': vector.expected_signature_agent}
            : {}),
        };

        expect(inspectShopifyWebhookSignature(requestHeaders).status).toBe(
          'present',
        );
        expect(await verifyContentDigest(requestHeaders, vector.body)).toBe(
          true,
        );

        const result = await verifyShopifyWebhookSignature({
          headers: requestHeaders,
          rawBody: vector.body,
          secrets: [vector.secret],
          expectedKeyId: vector.expected_keyid,
          nowSec: vector.created + 60,
        });

        expect(result).toEqual({
          valid: true,
          label: 'shopify-webhook',
          keyId: vector.expected_keyid,
        });

        // Also verify Uint8Array rawBody input
        const bytesResult = await verifyShopifyWebhookSignature({
          headers: requestHeaders,
          rawBody: new TextEncoder().encode(vector.body),
          secrets: [vector.secret],
          expectedKeyId: vector.expected_keyid,
          nowSec: vector.created + 60,
        });
        expect(bytesResult.valid).toBe(true);
      },
    );

    it('validates app classic https wire vector through shopify.webhooks.validate', async () => {
      const vector = WIRE_VECTORS[0];
      jest.spyOn(Date, 'now').mockReturnValue((vector.created + 60) * 1000);

      const shopify = shopifyApi(
        testConfig({
          apiKey: vector.expected_keyid,
          apiSecretKey: vector.secret,
        }),
      );
      const app = getTestApp(shopify);

      const response = await request(app)
        .post('/webhooks')
        .set({
          ...vector.headers,
          'Content-Digest': vector.expected_content_digest,
          'Signature-Input': vector.expected_signature_input,
          Signature: vector.expected_signature,
        })
        .send(vector.body)
        .expect(200);

      expect(response.body.data).toEqual({
        valid: true,
        webhookType: 'webhooks',
        topic: 'ORDERS_CREATE',
        domain: 'snowdevil.myshopify.com',
        apiVersion: '2026-10',
        webhookId: vector.webhook_id,
        hmac: 'legacy-unchanged',
        eventId: '98880550-7158-44d4-b7cd-2c97c8a091b5',
        triggeredAt: '2026-10-07T18:00:00.000000Z',
      });
    });

    it('validates app nge https wire vector through shopify.webhooks.validate', async () => {
      const vector = WIRE_VECTORS[1];
      jest.spyOn(Date, 'now').mockReturnValue((vector.created + 60) * 1000);

      const shopify = shopifyApi(
        testConfig({
          apiKey: vector.expected_keyid,
          apiSecretKey: vector.secret,
        }),
      );
      const app = getTestApp(shopify);

      const response = await request(app)
        .post('/webhooks')
        .set({
          ...vector.headers,
          'Content-Digest': vector.expected_content_digest,
          'Signature-Input': vector.expected_signature_input,
          Signature: vector.expected_signature,
        })
        .send(vector.body)
        .expect(200);

      expect(response.body.data).toEqual({
        valid: true,
        webhookType: 'events',
        topic: 'PRODUCT',
        domain: 'snowdevil.myshopify.com',
        apiVersion: '2026-10',
        webhookId: vector.webhook_id,
        hmac: 'legacy-nge-unchanged',
        handle: 'product-updates',
        action: 'update',
        triggeredAt: '2026-10-07T18:00:00.000000Z',
      });
    });

    it('validates composed wba sig1 wire vector through shopify.webhooks.validate', async () => {
      const vector = WIRE_VECTORS[4];
      jest.spyOn(Date, 'now').mockReturnValue((vector.created + 60) * 1000);

      const shopify = shopifyApi(
        testConfig({
          apiKey: vector.expected_keyid,
          apiSecretKey: vector.secret,
        }),
      );
      const app = getTestApp(shopify);

      const response = await request(app)
        .post('/webhooks')
        .set({
          ...vector.headers,
          'Content-Digest': vector.expected_content_digest,
          'Signature-Input': vector.expected_signature_input,
          Signature: vector.expected_signature,
          'Signature-Agent': vector.expected_signature_agent!,
        })
        .send(vector.body)
        .expect(200);

      expect(response.body.data).toMatchObject({
        valid: true,
        webhookType: 'webhooks',
        topic: 'ORDERS_CREATE',
        domain: 'snowdevil.myshopify.com',
        webhookId: vector.webhook_id,
      });
    });
  });

  describe('shopify-webhook-v1 acceptance criteria', () => {
    const rawBody = '{"id":123,"status":"paid"}';
    const baseCreated = 1791396000;

    function classicHeaders(apiKey: string) {
      return {
        'Content-Type': 'application/json',
        'Shopify-Api-Key': apiKey,
        'X-Shopify-Api-Version': '2026-10',
        'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
        'X-Shopify-Topic': 'orders/create',
        'X-Shopify-Webhook-Id': 'wh-attempt-1',
      };
    }

    function eventsHeaders(apiKey: string) {
      return {
        'Content-Type': 'application/json',
        'Shopify-Api-Key': apiKey,
        'Shopify-Api-Version': '2026-10',
        'Shopify-Shop-Domain': 'snowdevil.myshopify.com',
        'Shopify-Topic': 'Product',
        'Shopify-Webhook-Id': 'evt-attempt-1',
        'Shopify-Action': 'update',
        'Shopify-Handle': 'my-sub',
      };
    }

    it('1. accepts valid first attempt for Classic and Events without legacy HMAC header', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const classicSigned = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      const classicRes = await request(app)
        .post('/webhooks')
        .set(classicSigned)
        .send(rawBody)
        .expect(200);

      expect(classicRes.body.data).toMatchObject({
        valid: true,
        webhookType: 'webhooks',
        topic: 'ORDERS_CREATE',
        domain: 'snowdevil.myshopify.com',
        webhookId: 'wh-attempt-1',
        hmac: '',
      });

      const eventsSigned = signRfc9421Webhook({
        body: rawBody,
        headers: eventsHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      const eventsRes = await request(app)
        .post('/webhooks')
        .set(eventsSigned)
        .send(rawBody)
        .expect(200);

      expect(eventsRes.body.data).toMatchObject({
        valid: true,
        webhookType: 'events',
        topic: 'PRODUCT',
        domain: 'snowdevil.myshopify.com',
        webhookId: 'evt-attempt-1',
        action: 'update',
        handle: 'my-sub',
        hmac: '',
      });
    });

    it('2. accepts a fresh retry >5m later with the same webhook-id and body', async () => {
      const retryCreated = baseCreated + 600;
      jest.spyOn(Date, 'now').mockReturnValue((retryCreated + 5) * 1000);

      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const retryHeaders = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: retryCreated,
        keyId: shopify.config.apiKey,
      });

      const res = await request(app)
        .post('/webhooks')
        .set(retryHeaders)
        .send(rawBody)
        .expect(200);

      expect(res.body.data).toMatchObject({
        valid: true,
        webhookId: 'wh-attempt-1',
      });
    });

    it('3. rejects expired replay beyond 30s clock skew even when valid legacy HMAC is present', async () => {
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);
      const expires = baseCreated + 300;

      const signed = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': hmac(shopify.config.apiSecretKey, rawBody),
        },
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        expires,
        keyId: shopify.config.apiKey,
      });

      // Exactly at expires + clockSkew (30s): valid
      jest
        .spyOn(Date, 'now')
        .mockReturnValue((expires + DEFAULT_CLOCK_SKEW_SEC) * 1000);
      const boundaryRes = await request(app)
        .post('/webhooks')
        .set(signed)
        .send(rawBody)
        .expect(200);
      expect(boundaryRes.body.data.valid).toBe(true);

      // 1 second past expires + clockSkew: MUST fail closed (no legacy fallback)
      jest
        .spyOn(Date, 'now')
        .mockReturnValue((expires + DEFAULT_CLOCK_SKEW_SEC + 1) * 1000);
      const expiredRes = await request(app)
        .post('/webhooks')
        .set(signed)
        .send(rawBody)
        .expect(200);
      expect(expiredRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Future created beyond clockSkew: MUST fail closed
      jest
        .spyOn(Date, 'now')
        .mockReturnValue((baseCreated - DEFAULT_CLOCK_SKEW_SEC - 1) * 1000);
      const futureRes = await request(app)
        .post('/webhooks')
        .set(signed)
        .send(rawBody)
        .expect(200);
      expect(futureRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });

    it('4. rejects tampered body (Content-Digest mismatch) without legacy fallback', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const tamperedBody = '{"id":123,"status":"refunded"}';
      const signed = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          // Even if attacker somehow had a valid legacy HMAC for tamperedBody
          'X-Shopify-Hmac-SHA256': hmac(
            shopify.config.apiSecretKey,
            tamperedBody,
          ),
        },
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      const res = await request(app)
        .post('/webhooks')
        .set(signed)
        .send(tamperedBody)
        .expect(200);

      expect(res.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });

    it('5. rejects tampered Shopify headers (modified value or omitted from covered components)', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const signed = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': hmac(shopify.config.apiSecretKey, rawBody),
        },
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      // Tamper X-Shopify-Topic value
      const tamperedTopicRes = await request(app)
        .post('/webhooks')
        .set({...signed, 'X-Shopify-Topic': 'app/uninstalled'})
        .send(rawBody)
        .expect(200);
      expect(tamperedTopicRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Tamper X-Shopify-Shop-Domain value
      const tamperedDomainRes = await request(app)
        .post('/webhooks')
        .set({...signed, 'X-Shopify-Shop-Domain': 'evil.myshopify.com'})
        .send(rawBody)
        .expect(200);
      expect(tamperedDomainRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Tamper X-Shopify-Webhook-Id value
      const tamperedIdRes = await request(app)
        .post('/webhooks')
        .set({...signed, 'X-Shopify-Webhook-Id': 'different-id'})
        .send(rawBody)
        .expect(200);
      expect(tamperedIdRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Omit X-Shopify-Topic from covered components even with valid signature over subset
      const missingCoverage = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        coveredHeaders: [
          'content-digest',
          'content-type',
          'shopify-api-key',
          'x-shopify-api-version',
          'x-shopify-shop-domain',
          'x-shopify-webhook-id',
        ],
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });
      const missingCoverageRes = await request(app)
        .post('/webhooks')
        .set(missingCoverage)
        .send(rawBody)
        .expect(200);
      expect(missingCoverageRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Events header tampering (topic, shop-domain, webhook-id)
      const eventsSigned = signRfc9421Webhook({
        body: rawBody,
        headers: eventsHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });
      for (const [headerName, tamperedValue] of [
        ['Shopify-Topic', 'Order'],
        ['Shopify-Shop-Domain', 'evil.myshopify.com'],
        ['Shopify-Webhook-Id', 'tampered-events-id'],
      ]) {
        const tamperedEventsRes = await request(app)
          .post('/webhooks')
          .set({...eventsSigned, [headerName]: tamperedValue})
          .send(rawBody)
          .expect(200);
        expect(tamperedEventsRes.body.data).toEqual({
          valid: false,
          reason: WebhookValidationErrorReason.InvalidHmac,
        });
      }

      // Events header present on request: positive control (with shopify-topic signed)
      // vs missing coverage (shopify-topic omitted from signed components)
      const eventsCoveredWithoutTopic = [
        'content-digest',
        'content-type',
        'shopify-api-key',
        'shopify-api-version',
        'shopify-action',
        'shopify-handle',
        'shopify-shop-domain',
        'shopify-webhook-id',
      ];
      const eventsFullCoverage = signRfc9421Webhook({
        body: rawBody,
        headers: eventsHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        coveredHeaders: [...eventsCoveredWithoutTopic, 'shopify-topic'],
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });
      const eventsFullCoverageRes = await request(app)
        .post('/webhooks')
        .set(eventsFullCoverage)
        .send(rawBody)
        .expect(200);
      expect(eventsFullCoverageRes.body.data.valid).toBe(true);

      const eventsMissingCoverage = signRfc9421Webhook({
        body: rawBody,
        headers: eventsHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        coveredHeaders: eventsCoveredWithoutTopic,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });
      const eventsMissingCoverageRes = await request(app)
        .post('/webhooks')
        .set(eventsMissingCoverage)
        .send(rawBody)
        .expect(200);
      expect(eventsMissingCoverageRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });

    it('6. passes through reverse-proxy URL, host, and forwarded header rewrites', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const signed = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      const res = await request(app)
        .post('/proxy/v2/webhooks?rewritten=1')
        .set({
          ...signed,
          Host: 'internal-gateway.local:8080',
          'X-Forwarded-Host': 'public-tunnel.trycloudflare.com',
          'X-Forwarded-Proto': 'http',
        })
        .send(rawBody)
        .expect(200);

      expect(res.body.data.valid).toBe(true);
    });

    it('7. handles multi-entry dictionaries (WBA sig1 in either order, dual-secret rotation, custom labels)', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const wbaInput =
        'sig1=("@method" "@target-uri" "content-digest" "signature-agent";key="sig1");created=1791396000;expires=1791396300;keyid="wba-key";tag="web-bot-auth"';
      const wbaSig = 'sig1=:AAAA:';

      const signed = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      // Reversed order: sig1 before shopify-webhook
      const reversedRes = await request(app)
        .post('/webhooks')
        .set({
          ...signed,
          'Signature-Input': `${wbaInput}, ${signed['Signature-Input']}`,
          Signature: `${wbaSig}, ${signed.Signature}`,
        })
        .send(rawBody)
        .expect(200);
      expect(reversedRes.body.data.valid).toBe(true);

      // Dual-secret rotation: shopify-webhook signed with unknown secret + shopify-webhook-2 signed with current secret
      const oldSigned = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: 'old-rotated-secret',
        created: baseCreated,
        keyId: shopify.config.apiKey,
        label: 'shopify-webhook',
      });
      const newSigned = signRfc9421Webhook({
        body: rawBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
        label: 'shopify-webhook-2',
      });

      const rotationRes = await request(app)
        .post('/webhooks')
        .set({
          ...newSigned,
          'Signature-Input': `${oldSigned['Signature-Input']}, ${newSigned['Signature-Input']}`,
          Signature: `${oldSigned.Signature}, ${newSigned.Signature}`,
        })
        .send(rawBody)
        .expect(200);
      expect(rotationRes.body.data.valid).toBe(true);

      // Custom label alone (not hardcoded to 'shopify-webhook')
      const customLabelRes = await request(app)
        .post('/webhooks')
        .set(newSigned)
        .send(rawBody)
        .expect(200);
      expect(customLabelRes.body.data.valid).toBe(true);

      // Multiple configured secrets passed directly to verifyShopifyWebhookSignature
      const multiSecretResult = await verifyShopifyWebhookSignature({
        headers: oldSigned,
        rawBody,
        secrets: [shopify.config.apiSecretKey, 'old-rotated-secret'],
        expectedKeyId: shopify.config.apiKey,
        nowSec: baseCreated + 10,
      });
      expect(multiSecretResult).toEqual({
        valid: true,
        label: 'shopify-webhook',
        keyId: shopify.config.apiKey,
      });
    });

    it('8. falls back to legacy HMAC ONLY when shopify-webhook-v1 is absent and fails closed otherwise', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);
      const validLegacyHmac = hmac(shopify.config.apiSecretKey, rawBody);

      // WBA sig1-only + valid legacy HMAC -> falls back and passes
      const wbaOnlyRes = await request(app)
        .post('/webhooks')
        .set({
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': validLegacyHmac,
          'Signature-Input':
            'sig1=("@method" "@target-uri");created=1791396000;expires=1791396300;keyid="wba";tag="web-bot-auth"',
          Signature: 'sig1=:AAAA:',
        })
        .send(rawBody)
        .expect(200);
      expect(wbaOnlyRes.body.data.valid).toBe(true);

      // Present shopify-webhook-v1 with invalid signature + valid legacy HMAC -> MUST fail closed
      const wrongSecretSigned = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': validLegacyHmac,
        },
        secret: 'wrong-secret',
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });
      const invalidSigRes = await request(app)
        .post('/webhooks')
        .set(wrongSecretSigned)
        .send(rawBody)
        .expect(200);
      expect(invalidSigRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Present shopify-webhook-v1 with wrong alg + valid legacy HMAC -> MUST fail closed
      const wrongAlgSigned = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': validLegacyHmac,
        },
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
        alg: 'rsa-pss-sha512',
      });
      const wrongAlgRes = await request(app)
        .post('/webhooks')
        .set(wrongAlgSigned)
        .send(rawBody)
        .expect(200);
      expect(wrongAlgRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Malformed Signature-Input + valid legacy HMAC -> MUST fail closed
      const malformedRes = await request(app)
        .post('/webhooks')
        .set({
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': validLegacyHmac,
          'Signature-Input': 'shopify-webhook=("content-digest";broken',
          Signature: 'shopify-webhook=:AAAA:',
        })
        .send(rawBody)
        .expect(200);
      expect(malformedRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Signature without Signature-Input + valid legacy HMAC -> MUST fail closed
      const sigOnlyRes = await request(app)
        .post('/webhooks')
        .set({
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': validLegacyHmac,
          Signature: 'shopify-webhook=:AAAA:',
        })
        .send(rawBody)
        .expect(200);
      expect(sigOnlyRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });

    it('9. enforces keyid matching config.apiKey and supports webhookKeyId / per-call keyId escape hatches', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      // Mismatched keyid even with valid secret + valid legacy HMAC -> MUST fail closed
      const mismatchedKeyId = signRfc9421Webhook({
        body: rawBody,
        headers: {
          ...classicHeaders(shopify.config.apiKey),
          'X-Shopify-Hmac-SHA256': hmac(shopify.config.apiSecretKey, rawBody),
        },
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: 'other-app-api-key',
      });
      const mismatchRes = await request(app)
        .post('/webhooks')
        .set(mismatchedKeyId)
        .send(rawBody)
        .expect(200);
      expect(mismatchRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });

      // Config-level webhookKeyId escape hatch for Admin shop webhooks ("shop:<domain>")
      const adminShopKeyId = 'shop:snowdevil.myshopify.com';
      const shopifyWithWebhookKeyId = shopifyApi(
        testConfig({webhookKeyId: adminShopKeyId}),
      );
      const adminApp = getTestApp(shopifyWithWebhookKeyId);

      const adminSigned = signRfc9421Webhook({
        body: rawBody,
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Api-Version': '2026-10',
          'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
          'X-Shopify-Topic': 'orders/paid',
          'X-Shopify-Webhook-Id': 'admin-wh-1',
        },
        secret: shopifyWithWebhookKeyId.config.apiSecretKey,
        created: baseCreated,
        keyId: adminShopKeyId,
      });
      const adminRes = await request(adminApp)
        .post('/webhooks')
        .set(adminSigned)
        .send(rawBody)
        .expect(200);
      expect(adminRes.body.data.valid).toBe(true);

      // Per-call keyId override takes precedence over config.webhookKeyId and config.apiKey
      const perCallApp = getTestApp(shopifyWithWebhookKeyId, 'default');
      const customSecretSigned = signRfc9421Webhook({
        body: rawBody,
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Api-Version': '2026-10',
          'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
          'X-Shopify-Topic': 'orders/paid',
          'X-Shopify-Webhook-Id': 'custom-wh-1',
        },
        secret: shopifyWithWebhookKeyId.config.apiSecretKey,
        created: baseCreated,
        keyId: 'default',
      });
      const perCallRes = await request(perCallApp)
        .post('/webhooks')
        .set(customSecretSigned)
        .send(rawBody)
        .expect(200);
      expect(perCallRes.body.data.valid).toBe(true);

      // Per-call keyId override rejects mismatched keyid
      const perCallMismatchRes = await request(perCallApp)
        .post('/webhooks')
        .set(adminSigned)
        .send(rawBody)
        .expect(200);
      expect(perCallMismatchRes.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });

    it('rejects non-JSON object body even with valid RFC 9421 signature', async () => {
      jest.spyOn(Date, 'now').mockReturnValue((baseCreated + 10) * 1000);
      const shopify = shopifyApi(testConfig());
      const app = getTestApp(shopify);

      const nonJsonBody = 'not-a-json-object';
      const signed = signRfc9421Webhook({
        body: nonJsonBody,
        headers: classicHeaders(shopify.config.apiKey),
        secret: shopify.config.apiSecretKey,
        created: baseCreated,
        keyId: shopify.config.apiKey,
      });

      const res = await request(app)
        .post('/webhooks')
        .set(signed)
        .send(nonJsonBody)
        .expect(200);

      expect(res.body.data).toEqual({
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      });
    });
  });

  describe('RFC 8941 parser & base64 unit edge cases', () => {
    it('strictly decodes valid base64 and rejects malformed base64', () => {
      expect(fromBase64('')).toEqual(new Uint8Array(0));
      expect(fromBase64('AAAA')).toEqual(new Uint8Array([0, 0, 0]));
      expect(fromBase64('Zg==')).toEqual(new Uint8Array([102]));
      expect(fromBase64('Zm8=')).toEqual(new Uint8Array([102, 111]));
      expect(fromBase64('Zm9v')).toEqual(new Uint8Array([102, 111, 111]));

      // Invalid length
      expect(fromBase64('AAA')).toBeNull();
      // Invalid characters
      expect(fromBase64('AAA!')).toBeNull();
      expect(fromBase64('AA A')).toBeNull();
      // Non-canonical padding bits
      expect(fromBase64('Zh==')).toBeNull();
      expect(fromBase64('Zm9=')).toBeNull();
    });

    it('rejects malformed RFC 8941 dictionaries', () => {
      expect(parseDictionary([])).toBeNull();
      expect(parseDictionary([''])).toBeNull();
      expect(parseDictionary(['   '])).toBeNull();
      // Trailing comma
      expect(parseDictionary(['a=1,'])).toBeNull();
      // Uppercase key
      expect(parseDictionary(['BadKey=1'])).toBeNull();
      // Unclosed inner list
      expect(parseDictionary(['a=("x"'])).toBeNull();
      // Unclosed string
      expect(parseDictionary(['a="unterminated'])).toBeNull();
      // Invalid escape
      expect(parseDictionary(['a="bad\\xescape"'])).toBeNull();
      // Unclosed byte sequence
      expect(parseDictionary(['a=:AAAA'])).toBeNull();
    });

    it('fails closed when Signature-Input contains any non-inner-list member', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'app-key-123',
          apiSecretKey: 'super-secret',
        }),
      );
      const body = '{"id":1}';
      const legacyHmac = hmac(shopify.config.apiSecretKey, body);

      for (const badSigInput of [
        'shopify-webhook=1;tag="shopify-webhook-v1"',
        'foo=1',
      ]) {
        expect(
          inspectShopifyWebhookSignature({'signature-input': badSigInput})
            .status,
        ).toBe('malformed');

        const result = await shopify.webhooks.validate({
          rawBody: body,
          rawRequest: {
            method: 'POST',
            url: '/webhooks',
            headers: {
              'X-Shopify-Topic': 'products/update',
              'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
              'X-Shopify-API-Version': '2026-10',
              'X-Shopify-Webhook-Id': 'wh-non-inner-list',
              'X-Shopify-Hmac-Sha256': legacyHmac,
              'Signature-Input': badSigInput,
              Signature: 'shopify-webhook=:AAAA:',
            },
          },
        });
        expect(result.valid).toBe(false);
        if (!result.valid) {
          expect(result.reason).toBe(WebhookValidationErrorReason.InvalidHmac);
        }
      }
    });

    it('rejects RFC 8941 .0 decimals for created and expires parameters', async () => {
      const body = '{"id":1}';
      const digest = `sha-256=:${crypto
        .createHash('sha256')
        .update(body)
        .digest('base64')}:`;
      const baseHeaders: Record<string, string> = {
        'Content-Digest': digest,
        'Content-Type': 'application/json',
        'X-Shopify-Webhook-Id': 'wh-decimal-ts',
      };
      const sigParams =
        '("content-digest" "content-type" "x-shopify-webhook-id");created=1791396000.0;expires=1791396300.0;keyid="app-key";alg="hmac-sha256";tag="shopify-webhook-v1"';
      const sigBase = [
        `"content-digest": ${digest}`,
        '"content-type": application/json',
        '"x-shopify-webhook-id": wh-decimal-ts',
        `"@signature-params": ${sigParams}`,
      ].join('\n');
      const sigB64 = hmac('super-secret', sigBase);

      const result = await verifyShopifyWebhookSignature({
        headers: {
          ...baseHeaders,
          'Signature-Input': `shopify-webhook=${sigParams}`,
          Signature: `shopify-webhook=:${sigB64}:`,
        },
        rawBody: body,
        secrets: ['super-secret'],
        expectedKeyId: 'app-key',
        nowSec: 1791396010,
      });

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.reason).toContain('non-integer created/expires');
      }
    });

    it('treats empty string webhookKeyId and keyId as unset and still enforces config.apiKey', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'expected-app-key',
          apiSecretKey: 'super-secret',
          webhookKeyId: '',
        }),
      );
      const body = '{"id":1}';
      const now = Math.floor(Date.now() / 1000);
      const reqHeaders = signRfc9421Webhook({
        body,
        secret: shopify.config.apiSecretKey,
        keyId: 'wrong-key-id',
        created: now - 5,
        headers: {
          'Content-Type': 'application/json',
          'Shopify-Api-Key': 'expected-app-key',
          'X-Shopify-Topic': 'products/update',
          'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
          'X-Shopify-API-Version': '2026-10',
          'X-Shopify-Webhook-Id': 'wh-empty-override',
        },
      });

      const fromConfig = await shopify.webhooks.validate({
        rawBody: body,
        rawRequest: {method: 'POST', url: '/webhooks', headers: reqHeaders},
      });
      expect(fromConfig.valid).toBe(false);

      const fromParam = await shopify.webhooks.validate({
        rawBody: body,
        keyId: '',
        rawRequest: {method: 'POST', url: '/webhooks', headers: reqHeaders},
      });
      expect(fromParam.valid).toBe(false);
    });

    it('rejects unsigned X-Shopify-Test, Shopify-Api-Key, or Shopify-Shop-Id headers when present', async () => {
      const shopify = shopifyApi(
        testConfig({
          apiKey: 'app-key-123',
          apiSecretKey: 'super-secret',
        }),
      );
      const body = '{"id":1}';
      const now = Math.floor(Date.now() / 1000);

      for (const injected of [
        {'X-Shopify-Test': 'true'},
        {'Shopify-Shop-Id': '999'},
        {'Shopify-Api-Key': 'app-key-123'},
      ]) {
        const signedHeaders = signRfc9421Webhook({
          body,
          secret: shopify.config.apiSecretKey,
          keyId: shopify.config.apiKey,
          created: now - 5,
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Topic': 'products/update',
            'X-Shopify-Shop-Domain': 'snowdevil.myshopify.com',
            'X-Shopify-API-Version': '2026-10',
            'X-Shopify-Webhook-Id': 'wh-injected-header',
          },
        });

        const result = await shopify.webhooks.validate({
          rawBody: body,
          rawRequest: {
            method: 'POST',
            url: '/webhooks',
            headers: {...signedHeaders, ...injected},
          },
        });
        expect(result.valid).toBe(false);
        if (!result.valid) {
          expect(result.reason).toBe(WebhookValidationErrorReason.InvalidHmac);
        }
      }
    });

    it('rejects missing or empty keyid even when expectedKeyId is unset', async () => {
      const body = '{"id":1}';
      const digest = `sha-256=:${crypto
        .createHash('sha256')
        .update(body)
        .digest('base64')}:`;

      for (const keyIdFragment of ['', ';keyid=""']) {
        const sigParams = `("content-digest" "x-shopify-webhook-id");created=1791396000;expires=1791396300${keyIdFragment};alg="hmac-sha256";tag="shopify-webhook-v1"`;
        const sigBase = `"content-digest": ${digest}\n"x-shopify-webhook-id": wh-no-keyid\n"@signature-params": ${sigParams}`;
        const sigB64 = hmac('super-secret', sigBase);

        const result = await verifyShopifyWebhookSignature({
          headers: {
            'Content-Digest': digest,
            'X-Shopify-Webhook-Id': 'wh-no-keyid',
            'Signature-Input': `shopify-webhook=${sigParams}`,
            Signature: `shopify-webhook=:${sigB64}:`,
          },
          rawBody: body,
          secrets: ['super-secret'],
          nowSec: 1791396010,
        });
        expect(result.valid).toBe(false);
        if (!result.valid) {
          expect(result.reason).toContain('keyid');
        }
      }
    });

    it('handles RFC 8941 escapes, duplicate keys/params, inner-list edge cases, and multi-value Signature-Input', async () => {
      // Valid escaped quotes and backslashes
      const escaped = parseDictionary(['a="hello \\"world\\" \\\\ end"']);
      expect(escaped?.get('a')).toMatchObject({
        type: 'item',
        value: {type: 'string', value: 'hello "world" \\ end'},
      });

      // Duplicate dictionary keys and duplicate params (last-value-wins per RFC 8941)
      const dupes = parseDictionary(['a=1;p=1;p=2, a=3']);
      expect(dupes?.get('a')).toMatchObject({
        type: 'item',
        value: {type: 'integer', value: 3},
      });
      const dupParams = parseDictionary(['a=1;p=1;p=2']);
      const memberA = dupParams?.get('a');
      expect(memberA?.params.get('p')).toEqual({type: 'integer', value: 2});

      // Inner-list syntax edge cases
      expect(parseDictionary(['a=()'])?.get('a')).toMatchObject({
        type: 'inner-list',
        items: [],
      });
      expect(parseDictionary(['a=( "x" )'])?.get('a')).toMatchObject({
        type: 'inner-list',
        items: [{value: {type: 'string', value: 'x'}}],
      });
      expect(parseDictionary(['a=(("nested"))'])).toBeNull();
      expect(parseDictionary(['a=("x""y")'])).toBeNull();

      // Empty Signature-Input fails closed
      expect(
        inspectShopifyWebhookSignature({'signature-input': ''}).status,
      ).toBe('malformed');

      // Multi-value Signature-Input array works
      const vec = WIRE_VECTORS[0];
      const multiInspect = inspectShopifyWebhookSignature({
        'signature-input': [
          'sig1=("@method");created=1791396000;expires=1791396300;keyid="k";tag="web-bot-auth"',
          vec.expected_signature_input,
        ],
        signature: [vec.expected_signature],
      });
      expect(multiInspect.status).toBe('present');

      // Covered component rejections: uppercase, component param, derived @method
      const body = '{"id":1}';
      const digest = `sha-256=:${crypto
        .createHash('sha256')
        .update(body)
        .digest('base64')}:`;
      for (const badComponents of [
        '("Content-Digest" "x-shopify-webhook-id")',
        '("content-digest";sf "x-shopify-webhook-id")',
        '("@method" "content-digest" "x-shopify-webhook-id")',
      ]) {
        const sigParams = `${badComponents};created=1791396000;expires=1791396300;keyid="app-key";alg="hmac-sha256";tag="shopify-webhook-v1"`;
        const sigB64 = hmac('super-secret', sigParams);
        const res = await verifyShopifyWebhookSignature({
          headers: {
            'Content-Digest': digest,
            'X-Shopify-Webhook-Id': 'wh-bad-comp',
            'Signature-Input': `shopify-webhook=${sigParams}`,
            Signature: `shopify-webhook=:${sigB64}:`,
          },
          rawBody: body,
          secrets: ['super-secret'],
          expectedKeyId: 'app-key',
          nowSec: 1791396010,
        });
        expect(res.valid).toBe(false);
      }
    });

    it('canonicalizes @signature-params so equivalent RFC 8941 whitespace verifies cleanly', async () => {
      const vec = WIRE_VECTORS[0];
      // Add valid RFC 8941 optional whitespace inside the Inner List and after semicolons
      const spacedSigInput = vec.expected_signature_input
        .replace('=("', '=( "')
        .replace('" "', '"  "')
        .replace('");', '" ); ')
        .replace(';expires=', '; expires=');

      const res = await verifyShopifyWebhookSignature({
        headers: {
          ...vec.headers,
          'Content-Digest': vec.expected_content_digest,
          'Signature-Input': spacedSigInput,
          Signature: vec.expected_signature,
        },
        rawBody: vec.body,
        secrets: [vec.secret],
        expectedKeyId: vec.expected_keyid,
        nowSec: vec.created + 10,
      });

      expect(res).toEqual({
        valid: true,
        label: 'shopify-webhook',
        keyId: vec.expected_keyid,
      });
    });
  });
});
