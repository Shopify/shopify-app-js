import {JwtPayload} from '@shopify/shopify-api';

/**
 * Returns the shop of an Admin session token, or undefined for any other token.
 *
 * Session tokens from checkout and customer account extensions are signed with
 * the same secret, so only an Admin token's claims may select an Admin session:
 * an https shop origin as the destination, issued by that shop's admin.
 */
export function getAdminTokenShop(payload: JwtPayload): string | undefined {
  const {dest, iss} = payload;
  if (typeof dest !== 'string' || !URL.canParse(dest)) return undefined;

  const destination = new URL(dest);
  if (
    typeof iss !== 'string' ||
    destination.protocol !== 'https:' ||
    (dest !== destination.origin && dest !== `${destination.origin}/`) ||
    (iss !== `${destination.origin}/admin` &&
      iss !== `${destination.host}/admin`)
  ) {
    return undefined;
  }

  return destination.hostname;
}
