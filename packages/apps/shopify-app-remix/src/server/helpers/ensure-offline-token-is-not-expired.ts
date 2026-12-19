import {Session} from '@shopify/shopify-api';

import {AppDistribution, BasicParams} from '../types';

import refreshToken, {InvalidRefreshTokenResponse} from './refresh-token';

// 5 minutes
export const WITHIN_MILLISECONDS_OF_EXPIRY = 5 * 60 * 1000;

export async function ensureOfflineTokenIsNotExpired(
  session: Session,
  params: BasicParams,
  shop: string,
) {
  const {config} = params;
  if (
    config.future?.expiringOfflineAccessTokens &&
    session.isExpired(WITHIN_MILLISECONDS_OF_EXPIRY) &&
    config.distribution !== AppDistribution.ShopifyAdmin &&
    session.refreshToken
  ) {
    let offlineSession: Session;
    try {
      offlineSession = await refreshToken(params, shop, session.refreshToken);
    } catch (error) {
      if (!(error instanceof InvalidRefreshTokenResponse)) throw error;

      const currentSession = await config.sessionStorage!.loadSession(
        params.api.session.getOfflineId(shop),
      );
      if (
        currentSession &&
        (currentSession.accessToken !== session.accessToken ||
          currentSession.refreshToken !== session.refreshToken)
      ) {
        return currentSession;
      }

      throw error;
    }

    await config.sessionStorage!.storeSession(offlineSession);
    return offlineSession;
  }
  return session;
}
