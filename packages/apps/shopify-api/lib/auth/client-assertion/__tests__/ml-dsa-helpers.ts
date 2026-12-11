import {base64url, decodeJwt, decodeProtectedHeader} from 'jose';

// Node.js implements ML-DSA in its Web Crypto API from 24.7.0 on. Node.js 22 does not, so on it an
// app cannot create the key and the ML-DSA-65 tests check that instead. This pins the version the
// docs name: a Node.js release that changes it fails these tests.
const [NODE_MAJOR, NODE_MINOR] = process.versions.node.split('.').map(Number);
export const ML_DSA_IN_WEB_CRYPTO =
  NODE_MAJOR > 24 || (NODE_MAJOR === 24 && NODE_MINOR >= 7);

export type MlDsaParameterSet = 'ML-DSA-44' | 'ML-DSA-65' | 'ML-DSA-87';

// Test-only keys. These never leave the process.
export async function mlDsaKeyPair(
  name: MlDsaParameterSet = 'ML-DSA-65',
  extractable = false,
): Promise<CryptoKeyPair> {
  return (await crypto.subtle.generateKey({name}, extractable, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
}

// `jose` v5 cannot verify ML-DSA, so this checks the signature with Web Crypto and decodes the
// header and claims with `jose`. It returns the parts for the test to assert on, and does not
// check the claims itself.
export async function verifyMlDsa65Assertion(
  assertion: string,
  publicKey: CryptoKey,
) {
  const parts = assertion.split('.');
  if (parts.length !== 3) {
    throw new Error(`expected a compact JWS, got ${parts.length} parts`);
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  const signature = base64url.decode(encodedSignature);
  const verified = await crypto.subtle.verify(
    {name: 'ML-DSA-65'},
    publicKey,
    signature,
    new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`),
  );

  return {
    verified,
    signatureLength: signature.length,
    protectedHeader: decodeProtectedHeader(assertion),
    payload: decodeJwt(assertion),
  };
}
