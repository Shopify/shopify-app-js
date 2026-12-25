import {ShopifyError} from '../../lib/error';

import {HashFormat} from './types';

type HMACSecret = string | ArrayBuffer;

const enc = new TextEncoder();

function getCryptoLib(): Crypto {
  return typeof (crypto as any)?.webcrypto === 'undefined'
    ? crypto
    : (crypto as any).webcrypto;
}

function hmacKeyData(secret: HMACSecret): BufferSource {
  return typeof secret === 'string' ? enc.encode(secret) : secret;
}

function toUint8Array(payload: string | Uint8Array): Uint8Array<ArrayBuffer> {
  if (typeof payload === 'string') {
    return enc.encode(payload);
  }
  if (payload.buffer instanceof ArrayBuffer) {
    return payload as Uint8Array<ArrayBuffer>;
  }
  const copy = new Uint8Array(payload.byteLength);
  copy.set(payload);
  return copy;
}

export async function createSHA256Digest(
  payload: string | Uint8Array,
): Promise<Uint8Array> {
  const cryptoLib = getCryptoLib();
  const digest = await cryptoLib.subtle.digest(
    'SHA-256',
    toUint8Array(payload),
  );
  return new Uint8Array(digest);
}

export async function importSHA256HMACVerifyKey(
  secret: HMACSecret,
): Promise<CryptoKey> {
  const cryptoLib = getCryptoLib();
  return cryptoLib.subtle.importKey(
    'raw',
    hmacKeyData(secret),
    {
      name: 'HMAC',
      hash: {name: 'SHA-256'},
    },
    false,
    ['verify'],
  );
}

export async function verifySHA256HMAC(
  key: CryptoKey,
  signature: Uint8Array,
  payload: string | Uint8Array,
): Promise<boolean> {
  const cryptoLib = getCryptoLib();
  return cryptoLib.subtle.verify(
    'HMAC',
    key,
    toUint8Array(signature),
    toUint8Array(payload),
  );
}

export async function createSHA256HMACBytes(
  secret: HMACSecret,
  payload: string | Uint8Array,
): Promise<Uint8Array> {
  const cryptoLib = getCryptoLib();
  const key = await cryptoLib.subtle.importKey(
    'raw',
    hmacKeyData(secret),
    {
      name: 'HMAC',
      hash: {name: 'SHA-256'},
    },
    false,
    ['sign'],
  );

  const signature = await cryptoLib.subtle.sign(
    'HMAC',
    key,
    toUint8Array(payload),
  );
  return new Uint8Array(signature);
}

export async function createSHA256HMAC(
  secret: HMACSecret,
  payload: string,
  returnFormat: HashFormat = HashFormat.Base64,
): Promise<string> {
  const signature = await createSHA256HMACBytes(secret, payload);
  return returnFormat === HashFormat.Base64
    ? asBase64(signature)
    : asHex(signature);
}

export async function deriveSHA256HMACKey(
  secret: string,
  info: string,
): Promise<ArrayBuffer> {
  const cryptoLib = getCryptoLib();
  const keyMaterial = await cryptoLib.subtle.importKey(
    'raw',
    enc.encode(secret),
    'HKDF',
    false,
    ['deriveBits'],
  );

  return cryptoLib.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(0),
      info: enc.encode(info),
    },
    keyMaterial,
    256,
  );
}

export function asHex(buffer: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

const LookupTable =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
export function asBase64(buffer: ArrayBuffer | Uint8Array): string {
  let output = '';

  const input = new Uint8Array(buffer);
  for (let i = 0; i < input.length;) {
    const byte1 = input[i++];
    const byte2 = input[i++];
    const byte3 = input[i++];

    const enc1 = byte1 >> 2;
    const enc2 = ((byte1 & 0b00000011) << 4) | (byte2 >> 4);
    let enc3 = ((byte2 & 0b00001111) << 2) | (byte3 >> 6);
    let enc4 = byte3 & 0b00111111;

    if (isNaN(byte2)) {
      enc3 = 64;
    }
    if (isNaN(byte3)) {
      enc4 = 64;
    }

    output +=
      LookupTable[enc1] +
      LookupTable[enc2] +
      LookupTable[enc3] +
      LookupTable[enc4];
  }
  return output;
}

const ReverseLookupTable = new Int16Array(128).fill(-1);
for (let i = 0; i < 64; i++) {
  ReverseLookupTable[LookupTable.charCodeAt(i)] = i;
}

export function fromBase64(b64: string): Uint8Array | null {
  if (b64.length === 0) {
    return new Uint8Array(0);
  }
  if (b64.length % 4 !== 0) {
    return null;
  }

  let padding = 0;
  if (b64.endsWith('==')) {
    padding = 2;
  } else if (b64.endsWith('=')) {
    padding = 1;
  }

  const outputLength = (b64.length / 4) * 3 - padding;
  const output = new Uint8Array(outputLength);
  let outIdx = 0;

  for (let i = 0; i < b64.length; i += 4) {
    const c0 = b64.charCodeAt(i);
    const c1 = b64.charCodeAt(i + 1);
    const c2 = b64.charCodeAt(i + 2);
    const c3 = b64.charCodeAt(i + 3);

    if (c0 >= 128 || c1 >= 128 || c2 >= 128 || c3 >= 128) {
      return null;
    }

    const v0 = ReverseLookupTable[c0];
    const v1 = ReverseLookupTable[c1];
    if (v0 < 0 || v1 < 0) {
      return null;
    }

    const isLastBlock = i + 4 === b64.length;
    if (isLastBlock && padding === 2) {
      // Last 4 bits of v1 must be 0 in canonical base64
      if ((v1 & 0x0f) !== 0) {
        return null;
      }
      output[outIdx++] = (v0 << 2) | (v1 >> 4);
    } else if (isLastBlock && padding === 1) {
      const v2 = ReverseLookupTable[c2];
      if (v2 < 0 || (v2 & 0x03) !== 0) {
        return null;
      }
      output[outIdx++] = (v0 << 2) | (v1 >> 4);
      output[outIdx++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
    } else {
      const v2 = ReverseLookupTable[c2];
      const v3 = ReverseLookupTable[c3];
      if (v2 < 0 || v3 < 0) {
        return null;
      }
      output[outIdx++] = (v0 << 2) | (v1 >> 4);
      output[outIdx++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
      output[outIdx++] = ((v2 & 0x03) << 6) | v3;
    }
  }

  return output;
}

export function timingSafeEqual(
  bufA: ArrayBuffer | Uint8Array,
  bufB: ArrayBuffer | Uint8Array,
): boolean {
  const viewA = ArrayBuffer.isView(bufA)
    ? new Uint8Array(bufA.buffer, bufA.byteOffset, bufA.byteLength)
    : new Uint8Array(bufA);
  const viewB = ArrayBuffer.isView(bufB)
    ? new Uint8Array(bufB.buffer, bufB.byteOffset, bufB.byteLength)
    : new Uint8Array(bufB);
  if (viewA.length !== viewB.length) {
    return false;
  }
  let out = 0;
  for (let i = 0; i < viewA.length; i++) {
    out |= viewA[i] ^ viewB[i];
  }
  return out === 0;
}

export function hashString(str: string, returnFormat: HashFormat): string {
  const buffer = new TextEncoder().encode(str);

  switch (returnFormat) {
    case HashFormat.Base64:
      return asBase64(buffer);
    case HashFormat.Hex:
      return asHex(buffer);
    default:
      throw new ShopifyError(`Unrecognized hash format '${returnFormat}'`);
  }
}
