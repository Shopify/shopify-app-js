import {logger} from '../logger';
import {
  isJsonObject,
  validateHmacFromRequestFactory,
} from '../utils/hmac-validator';
import {HmacValidationType, ValidationErrorReason} from '../utils/types';
import {
  abstractConvertRequest,
  getHeader,
  Headers,
  NormalizedRequest,
} from '../../runtime/http';
import {ConfigInterface} from '../base-types';
import {ShopifyEventsHeader, ShopifyHeader} from '../types';

import {
  EventsWebhookFields,
  WEBHOOK_HEADER_NAMES,
  WebhooksWebhookFields,
  WebhookType,
  WebhookTypeValue,
  WebhookValidateParams,
  WebhookValidation,
  WebhookValidationErrorReason,
  WebhookValidationMissingHeaders,
  WebhookValidationValid,
} from './types';
import {topicForStorage} from './registry';
import {
  DEFAULT_CLOCK_SKEW_SEC,
  inspectShopifyWebhookSignature,
  verifyShopifyWebhookSignature,
} from './rfc9421';

function detectWebhookType(headers: Headers): WebhookTypeValue {
  const eventsHeaders = WEBHOOK_HEADER_NAMES[WebhookType.Events];
  if (
    getHeader(headers, eventsHeaders.hmac) ||
    getHeader(headers, eventsHeaders.webhookId) ||
    getHeader(headers, eventsHeaders.topic)
  ) {
    return WebhookType.Events;
  }

  return WebhookType.Webhooks;
}

const REQUIRED_COVERED_METADATA_HEADERS = [
  ShopifyHeader.ApiKey,
  ShopifyEventsHeader.Action,
  ShopifyEventsHeader.ApiVersion,
  ShopifyEventsHeader.Handle,
  ShopifyEventsHeader.Domain,
  'shopify-shop-id',
  ShopifyEventsHeader.Topic,
  ShopifyEventsHeader.TriggeredAt,
  ShopifyEventsHeader.WebhookId,
  ShopifyHeader.ApiVersion,
  ShopifyHeader.EventId,
  ShopifyHeader.Name,
  ShopifyHeader.Domain,
  'x-shopify-test',
  ShopifyHeader.Topic,
  ShopifyHeader.TriggeredAt,
  ShopifyHeader.WebhookId,
].map((header) => header.toLowerCase());

function getRequiredCoveredComponents(
  headers: Headers,
  webhookType: WebhookTypeValue,
): string[] {
  const headerNames = WEBHOOK_HEADER_NAMES[webhookType];
  const required = new Set<string>([
    'content-digest',
    headerNames.webhookId.toLowerCase(),
  ]);

  for (const headerName of REQUIRED_COVERED_METADATA_HEADERS) {
    if (getHeader(headers, headerName)) {
      required.add(headerName);
    }
  }

  return [...required];
}

export function validateFactory(config: ConfigInterface) {
  return async function validate({
    rawBody,
    keyId,
    ...adapterArgs
  }: WebhookValidateParams): Promise<WebhookValidation> {
    const request: NormalizedRequest =
      await abstractConvertRequest(adapterArgs);

    if (!rawBody.length) {
      return {
        valid: false,
        reason: WebhookValidationErrorReason.MissingBody,
      };
    }

    const webhookType = detectWebhookType(request.headers);
    const signatureInspection = inspectShopifyWebhookSignature(request.headers);

    if (signatureInspection.status === 'malformed') {
      const log = logger(config);
      await log.debug(
        'Webhook RFC 9421 signature headers are malformed; rejecting request without falling back to legacy HMAC.',
      );
      return {
        valid: false,
        reason: WebhookValidationErrorReason.InvalidHmac,
      };
    }

    if (signatureInspection.status === 'present') {
      const requiredComponents = getRequiredCoveredComponents(
        request.headers,
        webhookType,
      );
      const expectedKeyId =
        keyId || config.webhookKeyId || config.apiKey || undefined;

      const verification = await verifyShopifyWebhookSignature({
        headers: request.headers,
        rawBody,
        secrets: [config.apiSecretKey],
        requiredComponents,
        expectedKeyId,
        clockSkewSec: DEFAULT_CLOCK_SKEW_SEC,
        candidates: signatureInspection.candidates,
      });

      if (!verification.valid) {
        const log = logger(config);
        await log.debug(
          `Webhook RFC 9421 signature validation failed: ${verification.reason}`,
        );
        return {
          valid: false,
          reason: WebhookValidationErrorReason.InvalidHmac,
        };
      }

      if (!isJsonObject(rawBody)) {
        const log = logger(config);
        await log.debug('Webhook request body is not a valid JSON object.');
        return {
          valid: false,
          reason: WebhookValidationErrorReason.InvalidHmac,
        };
      }

      return checkWebhookHeaders(request.headers, webhookType, false);
    }

    const validHmacResult = await validateHmacFromRequestFactory(config)({
      type: HmacValidationType.Webhook,
      rawBody,
      webhookType,
      ...adapterArgs,
    });

    if (!validHmacResult.valid) {
      if (validHmacResult.reason === ValidationErrorReason.InvalidHmac) {
        const log = logger(config);
        await log.debug(
          "Webhook HMAC validation failed. Please note that events manually triggered from a store's Notifications settings will fail this validation. To test this, please use the CLI or trigger the actual event in a development store.",
        );
      }
      return validHmacResult;
    }

    return checkWebhookHeaders(request.headers, webhookType, true);
  };
}

function getRequiredHeader(
  headers: Headers,
  headerName: string,
  missingHeaders: string[],
): string | undefined {
  const value = getHeader(headers, headerName);
  if (!value) {
    missingHeaders.push(headerName);
  }
  return value;
}

function checkWebhookHeaders(
  headers: Headers,
  webhookType: WebhookTypeValue,
  requireLegacyHmac: boolean,
): WebhookValidationMissingHeaders | WebhookValidationValid {
  if (webhookType === WebhookType.Webhooks) {
    return checkWebhooksHeaders(headers, requireLegacyHmac);
  }
  return checkEventsHeaders(headers, requireLegacyHmac);
}

function checkWebhooksHeaders(
  headers: Headers,
  requireLegacyHmac: boolean,
): WebhookValidationMissingHeaders | WebhookValidationValid {
  const headerNames = WEBHOOK_HEADER_NAMES[WebhookType.Webhooks];
  const missingHeaders: string[] = [];

  const hmac = requireLegacyHmac
    ? getRequiredHeader(headers, headerNames.hmac, missingHeaders)
    : (getHeader(headers, headerNames.hmac) ?? '');
  const topic = getRequiredHeader(headers, headerNames.topic, missingHeaders);
  const domain = getRequiredHeader(headers, headerNames.domain, missingHeaders);
  const apiVersion = getRequiredHeader(
    headers,
    headerNames.apiVersion,
    missingHeaders,
  );
  const webhookId = getRequiredHeader(
    headers,
    headerNames.webhookId,
    missingHeaders,
  );

  if (missingHeaders.length) {
    return {
      valid: false,
      reason: WebhookValidationErrorReason.MissingHeaders,
      missingHeaders,
    };
  }

  const fields: WebhooksWebhookFields = {
    webhookType: WebhookType.Webhooks,
    hmac: hmac!,
    topic: topicForStorage(topic!),
    domain: domain!,
    apiVersion: apiVersion!,
    webhookId: webhookId!,
  };

  const name = getHeader(headers, headerNames.name);
  if (name) fields.name = name;

  const triggeredAt = getHeader(headers, headerNames.triggeredAt);
  if (triggeredAt) fields.triggeredAt = triggeredAt;

  const eventId = getHeader(headers, headerNames.eventId);
  if (eventId) fields.eventId = eventId;

  return {valid: true, ...fields};
}

function checkEventsHeaders(
  headers: Headers,
  requireLegacyHmac: boolean,
): WebhookValidationMissingHeaders | WebhookValidationValid {
  const headerNames = WEBHOOK_HEADER_NAMES[WebhookType.Events];
  const missingHeaders: string[] = [];

  const hmac = requireLegacyHmac
    ? getRequiredHeader(headers, headerNames.hmac, missingHeaders)
    : (getHeader(headers, headerNames.hmac) ?? '');
  const topic = getRequiredHeader(headers, headerNames.topic, missingHeaders);
  const domain = getRequiredHeader(headers, headerNames.domain, missingHeaders);
  const apiVersion = getRequiredHeader(
    headers,
    headerNames.apiVersion,
    missingHeaders,
  );
  const webhookId = getRequiredHeader(
    headers,
    headerNames.webhookId,
    missingHeaders,
  );

  if (missingHeaders.length) {
    return {
      valid: false,
      reason: WebhookValidationErrorReason.MissingHeaders,
      missingHeaders,
    };
  }

  const fields: EventsWebhookFields = {
    webhookType: WebhookType.Events,
    hmac: hmac!,
    topic: topicForStorage(topic!),
    domain: domain!,
    apiVersion: apiVersion!,
    webhookId: webhookId!,
  };

  const handle = getHeader(headers, headerNames.handle);
  if (handle) fields.handle = handle;

  const action = getHeader(headers, headerNames.action);
  if (action) fields.action = action;

  const triggeredAt = getHeader(headers, headerNames.triggeredAt);
  if (triggeredAt) fields.triggeredAt = triggeredAt;

  return {valid: true, ...fields};
}
