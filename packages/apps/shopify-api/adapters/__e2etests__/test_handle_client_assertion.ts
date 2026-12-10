import {jwtVerify} from 'jose';

// The module behind the `createClientAssertion` export of the package root. The bare specifier
// resolves to the built dist, so the harness would silently test a stale build; the other test
// apps import their sources the same way.
import {createClientAssertion} from '../../lib/auth/client-assertion';

// This runs inside each test app, so the signer is exercised in every runtime we support rather
// than only under Node in the unit suite. Exhaustive input checks live in the unit tests; this
// covers the signing path itself, the claims we promise, and ECDSA rejection.
const SHOP = 'E2E-Test-Shop.myshopify.com';
const CANONICAL_AUDIENCE =
  'https://e2e-test-shop.myshopify.com/admin/oauth/access_token';
const CLIENT_ID = 'E2eClientId';
const KID = 'E2eKid';
const ECDSA_KEY_MESSAGE =
  'createClientAssertion no longer supports ECDSA keys (ES256). Sign with an RSASSA-PKCS1-v1_5 SHA-256 key (RS256) with a modulus of 3072 bits or more.';

interface CheckResult {
  testPassed: boolean;
  testFailedDebug: string;
}

export const handleClientAssertionTest = async (): Promise<CheckResult> => {
  const failures: string[] = [];

  try {
    const {privateKey, publicKey} = (await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      false,
      ['sign', 'verify'],
    )) as CryptoKeyPair;

    const assertion = await createClientAssertion({
      shop: SHOP,
      clientId: CLIENT_ID,
      kid: KID,
      privateKey,
    });

    const {payload, protectedHeader} = await jwtVerify(assertion, publicKey, {
      algorithms: ['RS256'],
      audience: CANONICAL_AUDIENCE,
      issuer: CLIENT_ID,
      subject: CLIENT_ID,
    });

    if (protectedHeader.alg !== 'RS256') {
      failures.push(`RS256: alg was ${protectedHeader.alg}`);
    }
    if (protectedHeader.typ !== 'JWT') {
      failures.push(`RS256: typ was ${protectedHeader.typ}`);
    }
    if (protectedHeader.kid !== KID) {
      failures.push(`RS256: kid was ${protectedHeader.kid}`);
    }
    if (payload.aud !== CANONICAL_AUDIENCE) {
      failures.push(`RS256: aud was ${payload.aud}`);
    }
    if (!Number.isInteger(payload.iat) || !Number.isInteger(payload.exp)) {
      failures.push('RS256: iat/exp were not integers');
    }
    if (payload.exp! - payload.iat! !== 60) {
      failures.push(
        `RS256: default lifetime was ${payload.exp! - payload.iat!}`,
      );
    }

    const second = await createClientAssertion({
      shop: SHOP,
      clientId: CLIENT_ID,
      kid: KID,
      privateKey,
    });
    const secondPayload = (await jwtVerify(second, publicKey)).payload;
    if (
      !payload.jti ||
      !secondPayload.jti ||
      payload.jti === secondPayload.jti
    ) {
      failures.push('RS256: jti was not fresh on the second call');
    }

    for (const namedCurve of ['P-256', 'P-384'] as const) {
      const {privateKey: ecdsaKey} = (await crypto.subtle.generateKey(
        {name: 'ECDSA', namedCurve},
        false,
        ['sign', 'verify'],
      )) as CryptoKeyPair;

      let rejectedWithExpectedMessage = false;
      try {
        await createClientAssertion({
          shop: SHOP,
          clientId: CLIENT_ID,
          kid: KID,
          privateKey: ecdsaKey,
        });
      } catch (error) {
        rejectedWithExpectedMessage =
          error instanceof Error && error.message === ECDSA_KEY_MESSAGE;
      }
      if (!rejectedWithExpectedMessage) {
        failures.push(
          `an ECDSA ${namedCurve} key was not rejected as expected`,
        );
      }
    }
  } catch (error) {
    failures.push(`threw: ${error.message}`);
  }

  return {
    testPassed: failures.length === 0,
    testFailedDebug:
      failures.length === 0
        ? ''
        : JSON.stringify({errorMessageReceived: failures.join('; ')}),
  };
};
