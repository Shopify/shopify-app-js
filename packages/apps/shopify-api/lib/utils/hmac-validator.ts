import {logger} from '../logger';
import {LogContext} from '../logger/types';
import {ShopifyHeader} from '../types';
import {
  AdapterArgs,
  abstractConvertRequest,
  getHeader,
} from '../../runtime/http';
import {ConfigInterface} from '../base-types';
import {createSHA256HMAC} from '../../runtime/crypto';
import {HashFormat} from '../../runtime/crypto/types';
import {AuthQuery} from '../auth/oauth/types';
import * as ShopifyErrors from '../error';
import {safeCompare} from '../auth/oauth/safe-compare';
import {
  WEBHOOK_HEADER_NAMES,
  WebhookType,
  WebhookTypeValue,
} from '../webhooks/types';

import ProcessedQuery from './processed-query';
import {sanitizeShop} from './shop-validator';
import {
  ValidationErrorReason,
  ValidationInvalid,
  HmacValidationType,
  ValidationValid,
  ValidationErrorReasonType,
} from './types';

const HMAC_TIMESTAMP_PERMITTED_CLOCK_TOLERANCE_SEC = 90;
const APP_PROXY_SINGLE_VALUE_PARAMS = new Set([
  'hmac',
  'logged_in_customer_id',
  'path_prefix',
  'shop',
  'signature',
  'timestamp',
]);

// Shopify adds these to every app proxy request. The signed string joins
// `key=value` pairs with no delimiter, so text inside one parameter, or text
// that runs from one parameter into the next, can stand in for another.
// Sorting puts these parameters in the order below, so a request is ambiguous,
// and is rejected, when there is more than one way to find their names in the
// signed string in that order.
const APP_PROXY_RESERVED_PARAMS = [
  'logged_in_customer_id',
  'path_prefix',
  'shop',
  'timestamp',
];

export type HMACSignator = 'admin' | 'appProxy';
type HmacQuery = AuthQuery | URLSearchParams;

export interface ValidateParams extends AdapterArgs {
  /**
   * The type of validation to perform, either 'flow' or 'webhook'.
   */
  type: HmacValidationType;
  /**
   * The raw body of the request.
   */
  rawBody: string;
  /**
   * The webhook type for header selection (optional, only for webhooks).
   */
  webhookType?: WebhookTypeValue;
}

function stringifyQueryForAdmin(query: AuthQuery): string {
  const processedQuery = new ProcessedQuery();
  Object.keys(query)
    .sort((val1, val2) => val1.localeCompare(val2))
    .forEach((key: string) => processedQuery.put(key, query[key]));

  return processedQuery.stringify(true);
}

function stringifyQueryForAppProxy(query: AuthQuery): string {
  // Shopify sorts the `key=value` pairs by character code, so localeCompare
  // can't be used here.
  return Object.entries(query)
    .map(
      ([key, value]) =>
        `${key}=${Array.isArray(value) ? value.join(',') : value}`,
    )
    .sort()
    .join('');
}

function assertUnambiguousAppProxyQuery(query: AuthQuery) {
  const {hmac: _hmac, signature: _signature, ...signedQuery} = query;
  const signedString = stringifyQueryForAppProxy(signedQuery);

  const present = APP_PROXY_RESERVED_PARAMS.filter(
    (reserved) => reserved in signedQuery,
  );

  for (const reserved of APP_PROXY_RESERVED_PARAMS) {
    if (!present.includes(reserved) && signedString.includes(`${reserved}=`)) {
      throw new ShopifyErrors.InvalidHmacError(
        `Query parameter "${reserved}" is ambiguous.`,
      );
    }
  }

  if (present.length === 0) {
    return;
  }

  // ways[i] counts the ways to find the first i names, in order, in the part of
  // the string scanned so far. Two is enough to know the query is ambiguous.
  const ways = [1, ...present.map(() => 0)];
  const names = new RegExp(`(?=(${present.join('|')})=)`, 'g');
  for (const [, name] of signedString.matchAll(names)) {
    const index = present.indexOf(name);
    ways[index + 1] = Math.min(ways[index + 1] + ways[index], 2);
  }

  if (ways[present.length] !== 1) {
    throw new ShopifyErrors.InvalidHmacError(
      'The app proxy query is ambiguous.',
    );
  }
}

// The end of a value is not marked in the signed string either, so a value can
// be cut short or run on into the text after it. The shop and the customer ID
// must still have the form Shopify sends.
function assertValidAppProxyValues(config: ConfigInterface, query: AuthQuery) {
  const {shop, logged_in_customer_id: customerId} = query;

  // Shopify sends the bare shop domain. sanitizeShop also accepts trailing
  // slashes and admin.shopify.com/store/<handle>.
  if (
    shop !== undefined &&
    (String(shop).includes('/') || !sanitizeShop(config)(shop))
  ) {
    throw new ShopifyErrors.InvalidHmacError(
      'Query parameter "shop" is not a valid shop domain.',
    );
  }

  if (customerId !== undefined && !/^[0-9]*$/.test(customerId)) {
    throw new ShopifyErrors.InvalidHmacError(
      'Query parameter "logged_in_customer_id" is not a customer ID.',
    );
  }
}

export function generateLocalHmac(config: ConfigInterface) {
  return async (
    params: AuthQuery,
    signator: HMACSignator = 'admin',
  ): Promise<string> => {
    const {hmac: _hmac, signature: _signature, ...query} = params;

    const queryString =
      signator === 'admin'
        ? stringifyQueryForAdmin(query)
        : stringifyQueryForAppProxy(query);

    return createSHA256HMAC(config.apiSecretKey, queryString, HashFormat.Hex);
  };
}

export function validateHmac(config: ConfigInterface) {
  return async (
    query: HmacQuery,
    {signator}: {signator: HMACSignator} = {signator: 'admin'},
  ): Promise<boolean> => {
    const normalizedQuery = normalizeQuery(query, signator);

    if (signator === 'admin' && !normalizedQuery.hmac) {
      throw new ShopifyErrors.InvalidHmacError(
        'Query does not contain an HMAC value.',
      );
    }

    if (signator === 'appProxy' && !normalizedQuery.signature) {
      throw new ShopifyErrors.InvalidHmacError(
        'Query does not contain a signature value.',
      );
    }

    if (signator === 'appProxy') {
      assertUnambiguousAppProxyQuery(normalizedQuery);
      assertValidAppProxyValues(config, normalizedQuery);
    }

    validateHmacTimestamp(normalizedQuery);

    const hmac =
      signator === 'appProxy'
        ? normalizedQuery.signature
        : normalizedQuery.hmac;
    const localHmac = await generateLocalHmac(config)(
      normalizedQuery,
      signator,
    );

    return safeCompare(hmac as string, localHmac);
  };
}

function normalizeQuery(query: HmacQuery, signator: HMACSignator): AuthQuery {
  if (!(query instanceof URLSearchParams)) {
    if (signator === 'appProxy') {
      for (const key of APP_PROXY_SINGLE_VALUE_PARAMS) {
        if (Array.isArray(query[key])) {
          throw new ShopifyErrors.InvalidHmacError(
            `Query parameter "${key}" must not appear more than once.`,
          );
        }
      }
    }

    return query;
  }

  const normalizedQuery = Object.create(null) as AuthQuery;
  for (const [key, value] of query.entries()) {
    const existingValue = normalizedQuery[key];
    if (existingValue === undefined) {
      normalizedQuery[key] = value;
    } else if (
      signator === 'appProxy' &&
      APP_PROXY_SINGLE_VALUE_PARAMS.has(key)
    ) {
      throw new ShopifyErrors.InvalidHmacError(
        `Query parameter "${key}" must not appear more than once.`,
      );
    } else {
      normalizedQuery[key] = `${existingValue},${value}`;
    }
  }

  return normalizedQuery;
}

export async function validateHmacString(
  config: ConfigInterface,
  data: string,
  hmac: string,
  format: HashFormat,
  logContext: LogContext = {},
) {
  const localHmac = await createSHA256HMAC(config.apiSecretKey, data, format);

  if (safeCompare(hmac, localHmac)) {
    return true;
  }

  if (!config.apiSecretKeyFallback) {
    return false;
  }

  const fallbackHmac = await createSHA256HMAC(
    config.apiSecretKeyFallback,
    data,
    format,
  );
  const validFallbackHmac = safeCompare(hmac, fallbackHmac);

  if (validFallbackHmac) {
    await logger(config).warning(
      'Request HMAC validated using apiSecretKeyFallback. Remove the fallback key after secret rotation is complete.',
      logContext,
    );
  }

  return validFallbackHmac;
}

export function getCurrentTimeInSec() {
  return Math.trunc(Date.now() / 1000);
}

export function validateHmacFromRequestFactory(config: ConfigInterface) {
  return async function validateHmacFromRequest({
    type,
    rawBody,
    webhookType,
    ...adapterArgs
  }: ValidateParams): Promise<ValidationInvalid | ValidationValid> {
    const request = await abstractConvertRequest(adapterArgs);
    if (!rawBody.length) {
      return fail(ValidationErrorReason.MissingBody, type, config);
    }

    // Use appropriate header based on webhook type
    const hmacHeaderName = webhookType
      ? WEBHOOK_HEADER_NAMES[webhookType].hmac
      : ShopifyHeader.Hmac;

    const hmac = getHeader(request.headers, hmacHeaderName);
    if (!hmac) {
      return fail(ValidationErrorReason.MissingHmac, type, config);
    }

    const logContext: LogContext = {};
    if (type === HmacValidationType.Webhook) {
      const headerNames =
        WEBHOOK_HEADER_NAMES[webhookType ?? WebhookType.Webhooks];
      const topic = getHeader(request.headers, headerNames.topic);
      const shop = getHeader(request.headers, headerNames.domain);
      const webhookId = getHeader(request.headers, headerNames.webhookId);
      if (topic) logContext.topic = topic;
      if (shop) logContext.shop = shop;
      if (webhookId) logContext.webhookId = webhookId;
    }

    const validHmac = await validateHmacString(
      config,
      rawBody,
      hmac,
      HashFormat.Base64,
      logContext,
    );
    if (!validHmac) {
      return fail(ValidationErrorReason.InvalidHmac, type, config);
    }

    // Webhook, Flow, and fulfillment service payloads are JSON objects that
    // start with "{". Any other body is rejected, even when its HMAC is valid.
    if (!isJsonObject(rawBody)) {
      return fail(ValidationErrorReason.InvalidHmac, type, config);
    }

    return succeed(type, config);
  };
}

export function isJsonObject(rawBody: string): boolean {
  // The body must start with "{", with nothing before it. String() keeps
  // untyped callers that pass a Buffer working.
  if (!String(rawBody).startsWith('{')) {
    return false;
  }

  try {
    const parsed = JSON.parse(rawBody);
    return (
      typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    );
  } catch {
    return false;
  }
}

function validateHmacTimestamp(query: AuthQuery) {
  const {timestamp} = query;

  if (
    timestamp === undefined ||
    timestamp === null ||
    Array.isArray(timestamp)
  ) {
    throw new ShopifyErrors.InvalidHmacError(
      'HMAC timestamp is missing or invalid',
    );
  }

  const parsedTimestamp = Number(timestamp);

  if (!Number.isInteger(parsedTimestamp)) {
    throw new ShopifyErrors.InvalidHmacError(
      'HMAC timestamp is missing or invalid',
    );
  }

  if (
    Math.abs(getCurrentTimeInSec() - parsedTimestamp) >
    HMAC_TIMESTAMP_PERMITTED_CLOCK_TOLERANCE_SEC
  ) {
    throw new ShopifyErrors.InvalidHmacError(
      'HMAC timestamp is outside of the tolerance range',
    );
  }
}

async function fail(
  reason: ValidationErrorReasonType,
  type: HmacValidationType,
  config: ConfigInterface,
): Promise<ValidationInvalid> {
  const log = logger(config);
  await log.debug(`${type} request is not valid`, {reason});

  return {
    valid: false,
    reason,
  };
}

async function succeed(
  type: HmacValidationType,
  config: ConfigInterface,
): Promise<ValidationValid> {
  const log = logger(config);
  await log.debug(`${type} request is valid`);

  return {
    valid: true,
  };
}
