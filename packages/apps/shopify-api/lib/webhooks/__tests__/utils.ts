import crypto from 'crypto';

import express from 'express';

import {ShopifyHeader} from '../../types';
import {WEBHOOK_HEADER_NAMES, WebhookTypeValue} from '../types';

export function getTestExpressApp() {
  const parseRawBody = (req: any, _res: any, next: any) => {
    req.setEncoding('utf8');
    req.rawBody = '';
    req.on('data', (chunk: any) => {
      req.rawBody += chunk;
    });
    req.on('end', () => {
      next();
    });
  };

  const app = express();
  app.use(parseRawBody);
  return app;
}

export function headers({
  apiVersion = '2023-01',
  domain = 'shop1.myshopify.io',
  hmac = 'fake',
  topic = 'products/create',
  webhookId = '123456789',
  lowercase = false,
  webhookType = 'webhooks' as WebhookTypeValue,
  // Events-specific fields
  handle = '',
  action = '',
  triggeredAt = '',
  eventId = '',
  // Webhooks specific
  name = '',
}: {
  apiVersion?: string;
  domain?: string;
  hmac?: string;
  topic?: string;
  webhookId?: string;
  lowercase?: boolean;
  webhookType?: WebhookTypeValue;
  handle?: string;
  action?: string;
  triggeredAt?: string;
  eventId?: string;
  name?: string;
} = {}) {
  if (webhookType === 'events') {
    const eventsHeaders = WEBHOOK_HEADER_NAMES.events;
    return {
      [ShopifyHeader.ApiVersion]: apiVersion,
      [ShopifyHeader.Domain]: domain,
      [ShopifyHeader.Hmac]: hmac,
      [ShopifyHeader.Topic]: topic,
      [ShopifyHeader.WebhookId]: webhookId,
      // Events shopify-* headers
      [eventsHeaders.apiVersion]: apiVersion,
      [eventsHeaders.domain]: domain,
      [eventsHeaders.hmac]: hmac,
      [eventsHeaders.topic]: topic,
      ...(webhookId && {[eventsHeaders.webhookId]: webhookId}),
      ...(handle && {[eventsHeaders.handle]: handle}),
      ...(action && {[eventsHeaders.action]: action}),
      ...(triggeredAt && {[eventsHeaders.triggeredAt]: triggeredAt}),
    };
  }

  // Webhooks headers
  return {
    [lowercase
      ? ShopifyHeader.ApiVersion.toLowerCase()
      : ShopifyHeader.ApiVersion]: apiVersion,
    [lowercase ? ShopifyHeader.Domain.toLowerCase() : ShopifyHeader.Domain]:
      domain,
    [lowercase ? ShopifyHeader.Hmac.toLowerCase() : ShopifyHeader.Hmac]: hmac,
    [lowercase ? ShopifyHeader.Topic.toLowerCase() : ShopifyHeader.Topic]:
      topic,
    [lowercase
      ? ShopifyHeader.WebhookId.toLowerCase()
      : ShopifyHeader.WebhookId]: webhookId,
    ...(name && {[lowercase ? 'x-shopify-name' : 'X-Shopify-Name']: name}),
    ...(triggeredAt && {
      [lowercase ? 'x-shopify-triggered-at' : 'X-Shopify-Triggered-At']:
        triggeredAt,
    }),
    ...(eventId && {
      [lowercase ? 'x-shopify-event-id' : 'X-Shopify-Event-Id']: eventId,
    }),
  };
}

export function hmac(secret: string, body: string) {
  return crypto.createHmac('sha256', secret).update(body).digest('base64');
}

export function signRfc9421Webhook({
  body,
  headers: baseHeaders,
  secret,
  coveredHeaders,
  created,
  expires = created + 300,
  keyId,
  label = 'shopify-webhook',
  alg = 'hmac-sha256',
  tag = 'shopify-webhook-v1',
}: {
  body: string;
  headers: Record<string, string>;
  secret: string;
  coveredHeaders?: string[];
  created: number;
  expires?: number;
  keyId: string;
  label?: string;
  alg?: string;
  tag?: string;
}): Record<string, string> {
  const digestB64 = crypto
    .createHash('sha256')
    .update(body, 'utf8')
    .digest('base64');
  const contentDigest = `sha-256=:${digestB64}:`;

  const allHeaders: Record<string, string> = {
    ...baseHeaders,
    'Content-Digest': contentDigest,
  };

  const lowerMap = new Map<string, string>();
  for (const [k, v] of Object.entries(allHeaders)) {
    lowerMap.set(k.toLowerCase(), v.trim());
  }

  const components = coveredHeaders ?? [
    'content-digest',
    ...[...lowerMap.keys()]
      .filter(
        (k) =>
          k !== 'content-digest' &&
          k !== 'x-shopify-hmac-sha256' &&
          k !== 'shopify-hmac-sha256',
      )
      .sort(),
  ];

  const componentList = components.map((c) => `"${c}"`).join(' ');
  const sigParams = `(${componentList});created=${created};expires=${expires};keyid="${keyId}";alg="${alg}";tag="${tag}"`;

  const baseLines = components.map((c) => `"${c}": ${lowerMap.get(c) ?? ''}`);
  baseLines.push(`"@signature-params": ${sigParams}`);
  const signatureBase = baseLines.join('\n');

  const sigB64 = crypto
    .createHmac('sha256', secret)
    .update(signatureBase, 'utf8')
    .digest('base64');

  return {
    ...allHeaders,
    'Signature-Input': `${label}=${sigParams}`,
    Signature: `${label}=:${sigB64}:`,
  };
}
