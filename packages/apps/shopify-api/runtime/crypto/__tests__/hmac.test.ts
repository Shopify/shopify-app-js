import {execSync} from 'child_process';

import {
  asBase64,
  createSHA256Digest,
  createSHA256HMAC,
  fromBase64,
  importSHA256HMACVerifyKey,
  timingSafeEqual,
  verifySHA256HMAC,
} from '..';
import {ShopifyError} from '../../../lib/error';
import {HashFormat} from '../types';
import {hashString} from '../utils';

const NUM_FUZZS = 100;
describe('Wrapper to create HMACs', () => {
  it('gives the same results as Node’s crypto API', async () => {
    const stdout = execSync(
      `node ./runtime/crypto/__tests__/produce-node-hmac.mjs ${NUM_FUZZS}`,
    );
    const output = JSON.parse(stdout.toString());

    for (let i = 0; i < NUM_FUZZS; i++) {
      const hmac = await createSHA256HMAC(output[i].secret, output[i].payload);

      expect(hmac).toEqual(output[i].hmac);
    }
  });
});

describe('Base64 encoder', () => {
  it('gives the same results as Node', async () => {
    const stdout = execSync(
      `node ./runtime/crypto/__tests__/produce-node-base64.mjs ${NUM_FUZZS}`,
    );
    const output = JSON.parse(stdout.toString());

    for (let i = 0; i < NUM_FUZZS; i++) {
      const b64Encoding = asBase64(
        new Uint8Array(
          output[i].hex
            .match(/../g)
            .map((hexChar: string) => parseInt(hexChar, 16)),
        ).buffer,
      );

      expect(b64Encoding).toEqual(output[i].base64);
    }
  });
});

describe('hashString', () => {
  it('can convert to base64', () => {
    const testString = 'this is my test string';
    expect(hashString(testString, HashFormat.Base64)).toEqual(
      'dGhpcyBpcyBteSB0ZXN0IHN0cmluZw==',
    );
  });

  it('can convert to hex', () => {
    const testString = 'this is my test string';
    expect(hashString(testString, HashFormat.Hex)).toEqual(
      '74686973206973206d79207465737420737472696e67',
    );
  });

  it('throws on unexpected format', () => {
    const testString = 'this is my test string';
    expect(() => hashString(testString, 'not-a-format' as any)).toThrow(
      ShopifyError,
    );
  });
});

describe('SHA-256 digest, strict base64, and HMAC verification helpers', () => {
  it('computes SHA-256 digest for string and Uint8Array payloads', async () => {
    const emptyDigest = await createSHA256Digest('');
    expect(asBase64(emptyDigest)).toEqual(
      '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU=',
    );

    const bytesDigest = await createSHA256Digest(new Uint8Array(0));
    expect(timingSafeEqual(emptyDigest, bytesDigest)).toBe(true);
  });

  it('decodes valid base64 and rejects malformed input', () => {
    const decoded = fromBase64('Zm9v');
    expect(decoded).toEqual(new Uint8Array([102, 111, 111]));
    expect(fromBase64('AAA')).toBeNull();
    expect(fromBase64('Zh==')).toBeNull();
  });

  it('verifies HMAC-SHA256 with imported verify keys and timingSafeEqual', async () => {
    const key = await importSHA256HMACVerifyKey('secret-key');
    const b64 = await createSHA256HMAC(
      'secret-key',
      'hello world',
      HashFormat.Base64,
    );
    const sigBytes = fromBase64(b64)!;
    expect(await verifySHA256HMAC(key, sigBytes, 'hello world')).toBe(true);
    expect(await verifySHA256HMAC(key, sigBytes, 'tampered')).toBe(false);

    const mutated = new Uint8Array(sigBytes);
    mutated[0] ^= 0xff;
    expect(timingSafeEqual(sigBytes, sigBytes)).toBe(true);
    expect(timingSafeEqual(sigBytes, mutated)).toBe(false);
    expect(timingSafeEqual(sigBytes, new Uint8Array(1))).toBe(false);
  });
});
