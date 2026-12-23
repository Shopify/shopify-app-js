import {JwtPayload} from '@shopify/shopify-api';

import {BasicParams} from '../../../types';
import {validateSessionToken} from '../../helpers/validate-session-token';
import {respondToInvalidSessionToken} from '../../helpers/respond-to-invalid-session-token';

export async function validateAdminSessionToken(
  params: BasicParams,
  request: Request,
  token: string,
): Promise<{payload: JwtPayload; shop: string}> {
  const payload = await validateSessionToken(params, request, token);
  const shop = getAdminTokenShop(payload);

  if (!shop) {
    throw respondToInvalidSessionToken({params, request});
  }

  return {payload, shop};
}

/**
 * Returns the shop of a session token issued by the shop's admin, or undefined
 * for any other token, such as one from a checkout or customer account
 * extension.
 */
export function getAdminTokenShop(payload: JwtPayload): string | undefined {
  if (
    typeof payload.dest !== 'string' ||
    typeof payload.iss !== 'string' ||
    !URL.canParse(payload.dest)
  ) {
    return undefined;
  }

  const destination = new URL(payload.dest);
  if (
    destination.protocol !== 'https:' ||
    (payload.dest !== destination.origin &&
      payload.dest !== `${destination.origin}/`) ||
    (payload.iss !== `${destination.origin}/admin` &&
      payload.iss !== `${destination.host}/admin`)
  ) {
    return undefined;
  }

  return destination.hostname;
}
