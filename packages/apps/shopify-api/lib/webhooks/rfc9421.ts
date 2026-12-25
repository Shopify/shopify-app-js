import {
  createSHA256Digest,
  fromBase64,
  importSHA256HMACVerifyKey,
  timingSafeEqual,
  verifySHA256HMAC,
} from '../../runtime/crypto';
import {getHeaders, Headers} from '../../runtime/http';
import {ShopifyEventsHeader, ShopifyHeader} from '../types';

export const SHOPIFY_WEBHOOK_V1_TAG = 'shopify-webhook-v1';
export const SHOPIFY_WEBHOOK_ALG = 'hmac-sha256';
export const DEFAULT_CLOCK_SKEW_SEC = 30;

export type SfBareItem =
  | {type: 'string'; value: string}
  | {type: 'token'; value: string}
  | {type: 'integer'; value: number}
  | {type: 'decimal'; value: number}
  | {type: 'boolean'; value: boolean}
  | {type: 'byte-sequence'; rawBase64: string; bytes: Uint8Array};

export type SfParamValue = SfBareItem;

export type SfInnerListMember = Extract<
  SfDictionaryMember,
  {type: 'inner-list'}
>;

export type SignatureInspectionResult =
  | {status: 'absent'}
  | {status: 'malformed'}
  | {status: 'present'; candidates: [string, SfInnerListMember][]};

export interface SfItem {
  value: SfBareItem;
  params: Map<string, SfParamValue>;
}

export type SfDictionaryMember =
  | {
      type: 'inner-list';
      items: SfItem[];
      params: Map<string, SfParamValue>;
    }
  | {
      type: 'item';
      value: SfBareItem;
      params: Map<string, SfParamValue>;
    };

export interface VerifyShopifyWebhookSignatureParams {
  headers: Headers;
  rawBody: string | Uint8Array;
  secrets: string[];
  requiredComponents?: string[];
  expectedKeyId?: string;
  nowSec?: number;
  clockSkewSec?: number;
  candidates?: [string, SfInnerListMember][];
}

export type VerifyShopifyWebhookSignatureResult =
  {valid: true; label: string; keyId?: string} | {valid: false; reason: string};

const WEBHOOK_ID_HEADERS = new Set([
  ShopifyHeader.WebhookId.toLowerCase(),
  ShopifyEventsHeader.WebhookId.toLowerCase(),
]);

function serializeBareItem(item: SfBareItem): string {
  switch (item.type) {
    case 'string':
      return `"${item.value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    case 'token':
      return item.value;
    case 'integer':
      return String(item.value);
    case 'decimal':
      return Number.isInteger(item.value)
        ? `${item.value}.0`
        : String(item.value);
    case 'boolean':
      return item.value ? '?1' : '?0';
    case 'byte-sequence':
      return `:${item.rawBase64}:`;
  }
}

function serializeParameters(params: Map<string, SfParamValue>): string {
  let out = '';
  for (const [key, value] of params.entries()) {
    if (value.type === 'boolean' && value.value === true) {
      out += `;${key}`;
    } else {
      out += `;${key}=${serializeBareItem(value)}`;
    }
  }
  return out;
}

function serializeSignatureParams(member: SfInnerListMember): string {
  const items = member.items
    .map(
      (item) =>
        `${serializeBareItem(item.value)}${serializeParameters(item.params)}`,
    )
    .join(' ');
  return `(${items})${serializeParameters(member.params)}`;
}

function trimOws(value: string): string {
  let start = 0;
  let end = value.length;
  while (start < end && (value[start] === ' ' || value[start] === '\t')) {
    start++;
  }
  while (end > start && (value[end - 1] === ' ' || value[end - 1] === '\t')) {
    end--;
  }
  return value.slice(start, end);
}

function isKeyStart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 0x61 && code <= 0x7a) || ch === '*';
}

function isKeyChar(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x61 && code <= 0x7a) ||
    (code >= 0x30 && code <= 0x39) ||
    ch === '_' ||
    ch === '-' ||
    ch === '.' ||
    ch === '*'
  );
}

function isTokenStart(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a) ||
    ch === '*'
  );
}

const TOKEN_EXTRA_CHARS = new Set([
  '!',
  '#',
  '$',
  '%',
  '&',
  "'",
  '*',
  '+',
  '-',
  '.',
  '^',
  '_',
  '`',
  '|',
  '~',
  ':',
  '/',
]);

function isTokenChar(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x41 && code <= 0x5a) ||
    (code >= 0x61 && code <= 0x7a) ||
    (code >= 0x30 && code <= 0x39) ||
    TOKEN_EXTRA_CHARS.has(ch)
  );
}

function isDigit(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return code >= 0x30 && code <= 0x39;
}

class SfParser {
  private pos = 0;

  constructor(private readonly input: string) {}

  private skipSp(): void {
    while (this.pos < this.input.length && this.input[this.pos] === ' ') {
      this.pos++;
    }
  }

  private skipOws(): void {
    while (
      this.pos < this.input.length &&
      (this.input[this.pos] === ' ' || this.input[this.pos] === '\t')
    ) {
      this.pos++;
    }
  }

  private parseKey(): string | null {
    if (this.pos >= this.input.length || !isKeyStart(this.input[this.pos])) {
      return null;
    }
    const start = this.pos;
    this.pos++;
    while (this.pos < this.input.length && isKeyChar(this.input[this.pos])) {
      this.pos++;
    }
    return this.input.slice(start, this.pos);
  }

  private parseString(): SfBareItem | null {
    if (this.input[this.pos] !== '"') {
      return null;
    }
    this.pos++;
    let out = '';
    while (this.pos < this.input.length) {
      const ch = this.input[this.pos];
      if (ch === '\\') {
        this.pos++;
        if (this.pos >= this.input.length) {
          return null;
        }
        const escaped = this.input[this.pos];
        if (escaped !== '"' && escaped !== '\\') {
          return null;
        }
        out += escaped;
        this.pos++;
      } else if (ch === '"') {
        this.pos++;
        return {type: 'string', value: out};
      } else {
        const code = ch.charCodeAt(0);
        if (code < 0x20 || code > 0x7e) {
          return null;
        }
        out += ch;
        this.pos++;
      }
    }
    return null;
  }

  private parseByteSequence(): SfBareItem | null {
    if (this.input[this.pos] !== ':') {
      return null;
    }
    this.pos++;
    const start = this.pos;
    while (this.pos < this.input.length && this.input[this.pos] !== ':') {
      this.pos++;
    }
    if (this.pos >= this.input.length) {
      return null;
    }
    const rawBase64 = this.input.slice(start, this.pos);
    this.pos++; // consume closing ':'
    const bytes = fromBase64(rawBase64);
    if (bytes === null) {
      return null;
    }
    return {type: 'byte-sequence', rawBase64, bytes};
  }

  private parseBoolean(): SfBareItem | null {
    if (this.input[this.pos] !== '?' || this.pos + 1 >= this.input.length) {
      return null;
    }
    const next = this.input[this.pos + 1];
    if (next === '0') {
      this.pos += 2;
      return {type: 'boolean', value: false};
    }
    if (next === '1') {
      this.pos += 2;
      return {type: 'boolean', value: true};
    }
    return null;
  }

  private parseNumber(): SfBareItem | null {
    const start = this.pos;
    if (this.input[this.pos] === '-') {
      this.pos++;
    }
    if (this.pos >= this.input.length || !isDigit(this.input[this.pos])) {
      return null;
    }
    let intDigits = 0;
    while (this.pos < this.input.length && isDigit(this.input[this.pos])) {
      this.pos++;
      intDigits++;
    }
    if (this.pos < this.input.length && this.input[this.pos] === '.') {
      if (intDigits > 12) {
        return null;
      }
      this.pos++;
      let fracDigits = 0;
      while (this.pos < this.input.length && isDigit(this.input[this.pos])) {
        this.pos++;
        fracDigits++;
      }
      if (fracDigits === 0 || fracDigits > 3) {
        return null;
      }
      const value = Number(this.input.slice(start, this.pos));
      if (!Number.isFinite(value)) {
        return null;
      }
      return {type: 'decimal', value};
    }
    if (intDigits > 15) {
      return null;
    }
    const value = Number(this.input.slice(start, this.pos));
    if (!Number.isSafeInteger(value)) {
      return null;
    }
    return {type: 'integer', value};
  }

  private parseToken(): SfBareItem | null {
    if (this.pos >= this.input.length || !isTokenStart(this.input[this.pos])) {
      return null;
    }
    const start = this.pos;
    this.pos++;
    while (this.pos < this.input.length && isTokenChar(this.input[this.pos])) {
      this.pos++;
    }
    return {type: 'token', value: this.input.slice(start, this.pos)};
  }

  private parseBareItem(): SfBareItem | null {
    if (this.pos >= this.input.length) {
      return null;
    }
    const ch = this.input[this.pos];
    if (ch === '"') {
      return this.parseString();
    }
    if (ch === ':') {
      return this.parseByteSequence();
    }
    if (ch === '?') {
      return this.parseBoolean();
    }
    if (ch === '-' || isDigit(ch)) {
      return this.parseNumber();
    }
    if (isTokenStart(ch)) {
      return this.parseToken();
    }
    return null;
  }

  private parseParameters(): Map<string, SfParamValue> | null {
    const params = new Map<string, SfParamValue>();
    while (this.pos < this.input.length && this.input[this.pos] === ';') {
      this.pos++;
      this.skipSp();
      const key = this.parseKey();
      if (key === null) {
        return null;
      }
      if (this.pos < this.input.length && this.input[this.pos] === '=') {
        this.pos++;
        const bare = this.parseBareItem();
        if (bare === null) {
          return null;
        }
        params.set(key, bare);
      } else {
        params.set(key, {type: 'boolean', value: true});
      }
    }
    return params;
  }

  private parseInnerList(): {
    items: SfItem[];
    params: Map<string, SfParamValue>;
  } | null {
    if (this.input[this.pos] !== '(') {
      return null;
    }
    this.pos++; // consume '('
    const items: SfItem[] = [];

    while (this.pos < this.input.length) {
      this.skipSp();
      if (this.pos < this.input.length && this.input[this.pos] === ')') {
        this.pos++; // consume ')'
        const params = this.parseParameters();
        if (params === null) {
          return null;
        }
        return {items, params};
      }
      const bare = this.parseBareItem();
      if (bare === null) {
        return null;
      }
      const itemParams = this.parseParameters();
      if (itemParams === null) {
        return null;
      }
      items.push({value: bare, params: itemParams});

      if (
        this.pos < this.input.length &&
        this.input[this.pos] !== ' ' &&
        this.input[this.pos] !== ')'
      ) {
        return null;
      }
    }

    return null;
  }

  parseDictionary(): Map<string, SfDictionaryMember> | null {
    const dict = new Map<string, SfDictionaryMember>();
    this.skipOws();
    if (this.pos >= this.input.length) {
      return null;
    }

    while (this.pos < this.input.length) {
      const key = this.parseKey();
      if (key === null) {
        return null;
      }

      if (this.pos < this.input.length && this.input[this.pos] === '=') {
        this.pos++;
        if (this.pos < this.input.length && this.input[this.pos] === '(') {
          const innerList = this.parseInnerList();
          if (innerList === null) {
            return null;
          }
          dict.set(key, {
            type: 'inner-list',
            items: innerList.items,
            params: innerList.params,
          });
        } else {
          const bare = this.parseBareItem();
          if (bare === null) {
            return null;
          }
          const params = this.parseParameters();
          if (params === null) {
            return null;
          }
          dict.set(key, {
            type: 'item',
            value: bare,
            params,
          });
        }
      } else {
        const params = this.parseParameters();
        if (params === null) {
          return null;
        }
        dict.set(key, {
          type: 'item',
          value: {type: 'boolean', value: true},
          params,
        });
      }

      this.skipOws();
      if (this.pos >= this.input.length) {
        break;
      }
      if (this.input[this.pos] !== ',') {
        return null;
      }
      this.pos++; // consume ','
      this.skipOws();
      if (this.pos >= this.input.length) {
        // Trailing comma is invalid per RFC 8941
        return null;
      }
    }

    return dict;
  }
}

/**
 * Parses one or more HTTP header values as an RFC 8941 Structured Fields Dictionary.
 * Returns `null` if the input is empty or malformed.
 */
export function parseDictionary(
  headerValues: string[],
): Map<string, SfDictionaryMember> | null {
  if (headerValues.length === 0) {
    return null;
  }
  const combined = headerValues.join(', ');
  return new SfParser(combined).parseDictionary();
}

/**
 * Verifies an RFC 9530 `Content-Digest` header's `sha-256` member against the exact raw body bytes.
 */
export async function verifyContentDigest(
  headers: Headers,
  rawBody: string | Uint8Array,
): Promise<boolean> {
  const digestHeaders = getHeaders(headers, ShopifyHeader.ContentDigest);
  const dict = parseDictionary(digestHeaders);
  if (!dict) {
    return false;
  }
  const sha256Member = dict.get('sha-256');
  if (
    !sha256Member ||
    sha256Member.type !== 'item' ||
    sha256Member.value.type !== 'byte-sequence'
  ) {
    return false;
  }

  const computedDigest = await createSHA256Digest(rawBody);
  return timingSafeEqual(computedDigest, sha256Member.value.bytes);
}

function isStringParam(
  param: SfParamValue | undefined,
  expected: string,
): boolean {
  return param?.type === 'string' && param.value === expected;
}

/**
 * Parses `Signature-Input` once and extracts `tag="shopify-webhook-v1"` candidates.
 *
 * - `'absent'`: No `Signature-Input`/`Signature` headers, or `Signature-Input` parses
 *   cleanly with zero `tag="shopify-webhook-v1"` members (e.g. Web Bot Auth `sig1`-only).
 *   Callers may fall back to legacy `[X-]Shopify-Hmac-SHA256`.
 * - `'present'`: At least one `tag="shopify-webhook-v1"` member exists. Callers MUST
 *   verify RFC 9421 and MUST NOT fall back to legacy HMAC.
 * - `'malformed'`: `Signature-Input` is unparseable, contains a non-inner-list member
 *   (invalid per RFC 9421 §4.1), or `Signature` is present without `Signature-Input`.
 *   Callers MUST fail closed.
 */
export function inspectShopifyWebhookSignature(
  headers: Headers,
): SignatureInspectionResult {
  const sigInputHeaders = getHeaders(headers, ShopifyHeader.SignatureInput);
  const sigHeaders = getHeaders(headers, ShopifyHeader.Signature);

  if (sigInputHeaders.length === 0 && sigHeaders.length === 0) {
    return {status: 'absent'};
  }
  if (sigInputHeaders.length === 0) {
    return {status: 'malformed'};
  }

  const sigInputDict = parseDictionary(sigInputHeaders);
  if (!sigInputDict) {
    return {status: 'malformed'};
  }

  const candidates: [string, SfInnerListMember][] = [];
  for (const [label, member] of sigInputDict.entries()) {
    if (member.type !== 'inner-list') {
      return {status: 'malformed'};
    }
    if (isStringParam(member.params.get('tag'), SHOPIFY_WEBHOOK_V1_TAG)) {
      candidates.push([label, member]);
    }
  }

  if (candidates.length > 0) {
    return {status: 'present', candidates};
  }

  return {status: 'absent'};
}

/**
 * Verifies an RFC 9421 (`shopify-webhook-v1`) webhook signature against the raw body and headers.
 */
export async function verifyShopifyWebhookSignature({
  headers,
  rawBody,
  secrets,
  requiredComponents = [],
  expectedKeyId,
  nowSec,
  clockSkewSec = DEFAULT_CLOCK_SKEW_SEC,
  candidates: preParsedCandidates,
}: VerifyShopifyWebhookSignatureParams): Promise<VerifyShopifyWebhookSignatureResult> {
  const sigHeaders = getHeaders(headers, ShopifyHeader.Signature);

  let candidates: [string, SfInnerListMember][];
  if (preParsedCandidates) {
    candidates = preParsedCandidates;
  } else {
    const inspection = inspectShopifyWebhookSignature(headers);
    if (inspection.status === 'malformed') {
      return {
        valid: false,
        reason: 'Missing or malformed Signature-Input / Signature header',
      };
    }
    if (inspection.status === 'absent') {
      return {
        valid: false,
        reason: `No ${SHOPIFY_WEBHOOK_V1_TAG} signature member found`,
      };
    }
    candidates = inspection.candidates;
  }

  const sigDict = parseDictionary(sigHeaders);
  if (!sigDict) {
    return {
      valid: false,
      reason: 'Missing or malformed Signature-Input / Signature header',
    };
  }

  const contentDigestValid = await verifyContentDigest(headers, rawBody);
  if (!contentDigestValid) {
    return {
      valid: false,
      reason: 'Missing or invalid Content-Digest header',
    };
  }

  const nonEmptySecrets = secrets.filter((secret) => secret.length > 0);
  if (nonEmptySecrets.length === 0) {
    return {
      valid: false,
      reason: 'No verification secrets configured',
    };
  }

  if (candidates.length === 0) {
    return {
      valid: false,
      reason: `No ${SHOPIFY_WEBHOOK_V1_TAG} signature member found`,
    };
  }

  const now = nowSec ?? Math.trunc(Date.now() / 1000);
  const normalizedRequired = requiredComponents.map((c) => c.toLowerCase());
  const verifyKeys = await Promise.all(
    nonEmptySecrets.map((secret) => importSHA256HMACVerifyKey(secret)),
  );
  let lastFailureReason = 'Signature verification failed';

  for (const [label, member] of candidates) {
    if (!isStringParam(member.params.get('alg'), SHOPIFY_WEBHOOK_ALG)) {
      lastFailureReason = `Unsupported signature algorithm for '${label}'`;
      continue;
    }

    const keyIdParam = member.params.get('keyid');
    const keyId =
      keyIdParam?.type === 'string' && keyIdParam.value.length > 0
        ? keyIdParam.value
        : undefined;
    if (!keyId) {
      lastFailureReason = `Missing or empty keyid parameter for '${label}'`;
      continue;
    }
    if (expectedKeyId && keyId !== expectedKeyId) {
      lastFailureReason = `Signature keyid '${keyId}' does not match expected key ID '${expectedKeyId}'`;
      continue;
    }

    const createdParam = member.params.get('created');
    const expiresParam = member.params.get('expires');
    if (createdParam?.type !== 'integer' || expiresParam?.type !== 'integer') {
      lastFailureReason = `Missing or non-integer created/expires parameters for '${label}'`;
      continue;
    }
    const created = createdParam.value;
    const expires = expiresParam.value;
    if (created > expires) {
      lastFailureReason = `Signature created timestamp exceeds expires for '${label}'`;
      continue;
    }
    if (now + clockSkewSec < created) {
      lastFailureReason = `Signature created timestamp is in the future for '${label}'`;
      continue;
    }
    if (now - clockSkewSec > expires) {
      lastFailureReason = `Signature has expired for '${label}'`;
      continue;
    }

    const sigMember = sigDict.get(label);
    if (
      !sigMember ||
      sigMember.type !== 'item' ||
      sigMember.value.type !== 'byte-sequence'
    ) {
      lastFailureReason = `Missing or invalid Signature byte sequence for '${label}'`;
      continue;
    }

    const coveredNames: string[] = [];
    const coveredSet = new Set<string>();
    let invalidComponent = false;
    for (const item of member.items) {
      if (item.value.type !== 'string' || item.params.size > 0) {
        invalidComponent = true;
        break;
      }
      const name = item.value.value;
      if (
        name.length === 0 ||
        name.startsWith('@') ||
        name !== name.toLowerCase() ||
        coveredSet.has(name)
      ) {
        invalidComponent = true;
        break;
      }
      coveredSet.add(name);
      coveredNames.push(name);
    }

    if (invalidComponent) {
      lastFailureReason = `Invalid covered component list for '${label}'`;
      continue;
    }

    if (!coveredSet.has('content-digest')) {
      lastFailureReason = `Covered components missing 'content-digest' for '${label}'`;
      continue;
    }

    let hasWebhookId = false;
    for (const webhookIdHeader of WEBHOOK_ID_HEADERS) {
      if (coveredSet.has(webhookIdHeader)) {
        hasWebhookId = true;
        break;
      }
    }
    if (!hasWebhookId) {
      lastFailureReason = `Covered components missing webhook ID header for '${label}'`;
      continue;
    }

    let missingRequired: string | undefined;
    for (const req of normalizedRequired) {
      if (!coveredSet.has(req)) {
        missingRequired = req;
        break;
      }
    }
    if (missingRequired) {
      lastFailureReason = `Covered components missing required header '${missingRequired}' for '${label}'`;
      continue;
    }

    // Build RFC 9421 Section 2.5 signature base
    const lines: string[] = [];
    let missingHeaderValue: string | undefined;
    for (const name of coveredNames) {
      const values = getHeaders(headers, name);
      if (values.length === 0) {
        missingHeaderValue = name;
        break;
      }
      const joined = values.map(trimOws).join(', ');
      lines.push(`"${name}": ${joined}`);
    }
    if (missingHeaderValue) {
      lastFailureReason = `Covered header '${missingHeaderValue}' not present on request for '${label}'`;
      continue;
    }
    lines.push(`"@signature-params": ${serializeSignatureParams(member)}`);
    const signatureBase = lines.join('\n');

    const sigBytes = sigMember.value.bytes;
    for (const key of verifyKeys) {
      if (await verifySHA256HMAC(key, sigBytes, signatureBase)) {
        return {valid: true, label, keyId};
      }
    }

    lastFailureReason = `Signature HMAC mismatch for '${label}'`;
  }

  return {valid: false, reason: lastFailureReason};
}
