import {SignJWT, base64url} from 'jose';

import {ConfigInterface} from '../../base-types';
import * as ShopifyErrors from '../../error';
import {logger as createLogger} from '../../logger';
import {LogSeverity} from '../../types';
import {
  canonicalShopDomain,
  isAsciiShopDomain,
} from '../../utils/shop-validator';

export interface CreateClientAssertionOptions {
  /**
   * The canonical permanent shop domain the assertion is for, e.g. `example.myshopify.com`.
   *
   * The host is lower-cased for the `aud` claim, which has to match the shop's canonical token
   * endpoint exactly.
   */
  shop: string;
  /**
   * The app's client ID, used as both the `iss` and `sub` claims.
   */
  clientId: string;
  /**
   * The identifier the app registered for this key, used as the `kid` header.
   */
  kid: string;
  /**
   * The app's private signing key: ML-DSA-65, RSASSA-PKCS1-v1_5 with SHA-256, or ECDSA P-256.
   *
   * An ML-DSA-65 key needs a runtime whose Web Crypto API implements ML-DSA, such as Node.js 24.7 or
   * later.
   *
   * Signing with ECDSA P-256 (ES256) or RSA keys shorter than 3072 bits is deprecated and emits a
   * one-time warning per process. Rotate to an ML-DSA-65 key or an RSA key of at least 3072 bits.
   *
   * The key is used for this call only. It is never stored, logged, or sent anywhere.
   */
  privateKey: CryptoKey;
  /**
   * How long the assertion is valid for, in seconds. Defaults to 60, maximum 300.
   *
   * Out-of-range values are rejected rather than clamped.
   */
  lifetimeSeconds?: number;
}

const DEFAULT_LIFETIME_SECONDS = 60;
const MAX_LIFETIME_SECONDS = 300;
const MIN_RSA_MODULUS_LENGTH = 2048;
const RECOMMENDED_MIN_RSA_MODULUS_LENGTH = 3072;
// The `alg` of RFC 9964 for ML-DSA-65, the only ML-DSA parameter set that Shopify verifies.
const ML_DSA_65 = 'ML-DSA-65';
const TOKEN_ENDPOINT_PATH = '/admin/oauth/access_token';
const CANONICAL_SHOP_DOMAIN = /^[a-z0-9][a-z0-9-_]*\.myshopify\.com$/;

type DeprecatedKeyKind = 'ES256' | 'RSA_UNDER_3072';

const DEPRECATED_KEY_WARNINGS: Record<DeprecatedKeyKind, string> = {
  ES256:
    'Signing client assertions with ES256 (ECDSA P-256) keys is deprecated. Shopify no longer accepts new ES256 keys, though existing registered keys continue to work. Rotate to an ML-DSA-65 key or an RSA key of at least 3072 bits.',
  RSA_UNDER_3072:
    'Signing client assertions with RSA keys shorter than 3072 bits is deprecated. Shopify no longer accepts new RSA keys under 3072 bits, though existing registered keys continue to work. Rotate to an ML-DSA-65 key or an RSA key of at least 3072 bits.',
};

const warnedDeprecatedKeyKinds = new Set<DeprecatedKeyKind>();

/** @internal */
export function resetDeprecatedKeyWarnings(): void {
  warnedDeprecatedKeyKinds.clear();
}

const SUPPORTED_KEY_MESSAGE =
  'createClientAssertion requires a private signing CryptoKey: ML-DSA-65, RSASSA-PKCS1-v1_5 with SHA-256 and a modulus of at least 2048 bits, or ECDSA P-256.';

const CRYPTO_KEY_MESSAGE =
  'createClientAssertion requires a WebCrypto CryptoKey. A Node KeyObject is not accepted: import the key with crypto.subtle.importKey, or with jose v6 or later, whose importPKCS8 and importJWK return a CryptoKey.';

/**
 * Creates a signed JWT client assertion for the client credentials grant.
 *
 * The app owns the key; this function signs one assertion with it and keeps nothing. It makes no
 * network request, and it cannot tell whether the key is registered or the app is installed —
 * Shopify checks that when the assertion is exchanged.
 *
 * Each call produces a new `jti`. An assertion is single-use, so a retried token request needs a
 * new call rather than a reused string.
 *
 * This function reads no configuration, so it can sign without a `shopifyApi` object. Apps that
 * have one can call `shopify.auth.createClientAssertion` instead, which fills in the client ID and
 * accepts the same shop domains the rest of the library does.
 */
export async function createClientAssertion({
  shop,
  clientId,
  kid,
  privateKey,
  lifetimeSeconds = DEFAULT_LIFETIME_SECONDS,
}: CreateClientAssertionOptions): Promise<string> {
  return signClientAssertion({
    audience: `https://${validateShop(shop)}${TOKEN_ENDPOINT_PATH}`,
    clientId,
    kid,
    privateKey,
    lifetimeSeconds,
  });
}

export interface ClientAssertionParams extends Omit<
  CreateClientAssertionOptions,
  'clientId'
> {
  /**
   * The app's client ID, used as both the `iss` and `sub` claims.
   *
   * Defaults to the configured `apiKey`, which is what `clientCredentials` sends as the
   * `client_id`. Shopify requires the two to match, so passing a different value here only makes
   * sense when the app signs for a client ID it is not configured with.
   */
  clientId?: string;
}

export type CreateClientAssertion = (
  params: ClientAssertionParams,
) => Promise<string>;

/**
 * Creates a signed JWT client assertion for `shopify.auth.clientCredentials`.
 *
 * Does the same work as {@link createClientAssertion}, with the app's configuration filled in.
 */
export function clientAssertion(
  config: ConfigInterface,
): CreateClientAssertion {
  return async ({shop, clientId, kid, privateKey, lifetimeSeconds}) =>
    signClientAssertion({
      audience: `https://${permanentShopDomain(config, shop)}${TOKEN_ENDPOINT_PATH}`,
      clientId: clientId ?? config.apiKey,
      kid,
      privateKey,
      lifetimeSeconds,
      config,
    });
}

interface SignClientAssertionOptions extends Omit<
  CreateClientAssertionOptions,
  'shop'
> {
  audience: string;
  config?: ConfigInterface;
}

// Shared by the plain function and by `shopify.auth.createClientAssertion`, which differ only in
// how they arrive at the audience, the client ID, and the logger configuration.
async function signClientAssertion({
  audience,
  clientId,
  kid,
  privateKey,
  lifetimeSeconds = DEFAULT_LIFETIME_SECONDS,
  config,
}: SignClientAssertionOptions): Promise<string> {
  const clientIdentifier = requireNonEmptyString(clientId, 'clientId');
  const keyId = requireNonEmptyString(kid, 'kid');
  const lifetime = validateLifetime(lifetimeSeconds);
  const alg = algorithmFor(privateKey);
  const deprecatedKeyKind = deprecatedKeyKindFor(privateKey, alg);

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = {alg, typ: 'JWT', kid: keyId};
  const claims = {
    iss: clientIdentifier,
    sub: clientIdentifier,
    aud: audience,
    jti: crypto.randomUUID(),
    iat: issuedAt,
    exp: issuedAt + lifetime,
  };

  const assertion =
    alg === ML_DSA_65
      ? await signWithMlDsa65(privateKey, header, claims)
      : await new SignJWT(claims).setProtectedHeader(header).sign(privateKey);

  if (deprecatedKeyKind) {
    await warnDeprecatedKeyOnce(deprecatedKeyKind, config);
  }

  return assertion;
}

// `jose` v5 has no ML-DSA, so this builds the compact JWS with its encoder and signs it with the
// runtime's Web Crypto API, which holds the key. The header and claims are the ones the RS256 path
// passes to `SignJWT`.
async function signWithMlDsa65(
  privateKey: CryptoKey,
  header: {alg: string; typ: string; kid: string},
  claims: {[claim: string]: string | number},
): Promise<string> {
  const signingInput = `${base64url.encode(JSON.stringify(header))}.${base64url.encode(JSON.stringify(claims))}`;
  // No context: pure ML-DSA with the empty context string, which is how RFC 9964 signs a JWS and
  // what Shopify verifies.
  const signature = await crypto.subtle.sign(
    {name: ML_DSA_65},
    privateKey,
    new TextEncoder().encode(signingInput),
  );

  return `${signingInput}.${base64url.encode(new Uint8Array(signature))}`;
}

function deprecatedKeyKindFor(
  privateKey: CryptoKey,
  alg: string,
): DeprecatedKeyKind | undefined {
  if (alg === 'ES256') {
    return 'ES256';
  }

  if (alg === 'RS256') {
    const {modulusLength} = privateKey.algorithm as RsaHashedKeyAlgorithm;
    if (modulusLength < RECOMMENDED_MIN_RSA_MODULUS_LENGTH) {
      return 'RSA_UNDER_3072';
    }
  }

  return undefined;
}

// `logger.deprecated` throws once the package reaches the target version, and no removal version
// has been set. Emit a non-breaking warning once per deprecated key kind per process instead,
// through the configured logger when available and `console.warn` when called standalone.
async function warnDeprecatedKeyOnce(
  kind: DeprecatedKeyKind,
  config?: ConfigInterface,
): Promise<void> {
  if (config && LogSeverity.Warning > config.logger.level) {
    return;
  }

  if (warnedDeprecatedKeyKinds.has(kind)) {
    return;
  }
  warnedDeprecatedKeyKinds.add(kind);

  const message = DEPRECATED_KEY_WARNINGS[kind];

  try {
    if (config) {
      await createLogger(config).warning(message);
    } else if (
      typeof console !== 'undefined' &&
      typeof console.warn === 'function'
    ) {
      console.warn(`[shopify-api/WARNING] ${message}`);
    }
  } catch {
    // Logging must never prevent signing from returning the assertion.
  }
}

// The configured method accepts every domain the rest of the library accepts, so apps on development
// domains can sign too. It deliberately does not apply `domainTransformations`: the audience
// names the shop the assertion is for, not the host the token request is routed to.
function permanentShopDomain(config: ConfigInterface, shop: string): string {
  requireAsciiShop(shop);

  const canonicalShop = canonicalShopDomain(config)(shop);

  if (!canonicalShop) {
    throw new ShopifyErrors.InvalidShopError(
      'createClientAssertion requires the shop\'s permanent domain, for example "example.myshopify.com".',
    );
  }

  return canonicalShop;
}

// Hostnames are case-insensitive, but the audience has to match the canonical endpoint exactly,
// so the host is normalised here. Nothing else the caller supplies is rewritten.
function validateShop(shop: string): string {
  requireAsciiShop(shop);

  const normalizedShop = typeof shop === 'string' ? shop.toLowerCase() : shop;

  if (
    typeof normalizedShop !== 'string' ||
    !CANONICAL_SHOP_DOMAIN.test(normalizedShop)
  ) {
    throw new ShopifyErrors.InvalidShopError(
      'createClientAssertion requires the canonical permanent shop domain, for example "example.myshopify.com".',
    );
  }

  return normalizedShop;
}

// Lower-casing is the first thing either path does, and it folds some non-ASCII characters into
// ASCII ones, so a caller could name one shop and get an audience for a different, real-looking
// one. Rejected before any normalisation runs.
function requireAsciiShop(shop: string): void {
  if (typeof shop === 'string' && !isAsciiShopDomain(shop)) {
    throw new ShopifyErrors.InvalidShopError(
      'createClientAssertion requires an ASCII shop domain. Lower-casing a non-ASCII character can turn it into a different, valid-looking domain, so it is rejected rather than normalised.',
    );
  }
}

function requireNonEmptyString(value: string, name: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ShopifyErrors.MissingRequiredArgument(
      `createClientAssertion requires a non-empty ${name}.`,
    );
  }

  return value;
}

function validateLifetime(lifetimeSeconds: number): number {
  if (
    typeof lifetimeSeconds !== 'number' ||
    !Number.isInteger(lifetimeSeconds) ||
    lifetimeSeconds <= 0 ||
    lifetimeSeconds > MAX_LIFETIME_SECONDS
  ) {
    throw new ShopifyErrors.InvalidClientAssertionError(
      `createClientAssertion requires lifetimeSeconds to be an integer between 1 and ${MAX_LIFETIME_SECONDS}. Out-of-range values are rejected, not clamped.`,
    );
  }

  return lifetimeSeconds;
}

function algorithmFor(
  privateKey: CryptoKey,
): typeof ML_DSA_65 | 'RS256' | 'ES256' {
  if (
    !privateKey ||
    typeof privateKey !== 'object' ||
    privateKey.type !== 'private'
  ) {
    throw new ShopifyErrors.InvalidClientAssertionError(SUPPORTED_KEY_MESSAGE);
  }

  // A Node KeyObject, which `jose` v5 returns from importPKCS8 and importJWK, has
  // `type === 'private'` and no `usages` at all. Without this guard the most likely mistake in the
  // library's own documented workflow reports a missing "sign" usage for a key that signs fine.
  if (typeof CryptoKey !== 'undefined' && !(privateKey instanceof CryptoKey)) {
    throw new ShopifyErrors.InvalidClientAssertionError(CRYPTO_KEY_MESSAGE);
  }

  const {usages} = privateKey;
  if (!Array.isArray(usages) || !usages.includes('sign')) {
    throw new ShopifyErrors.InvalidClientAssertionError(
      'createClientAssertion requires a CryptoKey that allows the "sign" usage.',
    );
  }

  const algorithm = privateKey.algorithm;

  switch (algorithm?.name) {
    case ML_DSA_65:
      return ML_DSA_65;
    case 'ML-DSA-44':
    case 'ML-DSA-87':
      throw new ShopifyErrors.InvalidClientAssertionError(
        `createClientAssertion got an ${algorithm.name} key. Use an ML-DSA-65 key, or an RSA key of at least 3072 bits.`,
      );
    case 'RSASSA-PKCS1-v1_5': {
      const {hash, modulusLength} = algorithm as RsaHashedKeyAlgorithm;

      if (hash?.name !== 'SHA-256') {
        throw new ShopifyErrors.InvalidClientAssertionError(
          SUPPORTED_KEY_MESSAGE,
        );
      }
      if (
        typeof modulusLength !== 'number' ||
        modulusLength < MIN_RSA_MODULUS_LENGTH
      ) {
        throw new ShopifyErrors.InvalidClientAssertionError(
          SUPPORTED_KEY_MESSAGE,
        );
      }

      return 'RS256';
    }
    case 'ECDSA': {
      const {namedCurve} = algorithm as EcKeyAlgorithm;

      if (namedCurve !== 'P-256') {
        throw new ShopifyErrors.InvalidClientAssertionError(
          SUPPORTED_KEY_MESSAGE,
        );
      }

      return 'ES256';
    }
    default:
      throw new ShopifyErrors.InvalidClientAssertionError(
        SUPPORTED_KEY_MESSAGE,
      );
  }
}
