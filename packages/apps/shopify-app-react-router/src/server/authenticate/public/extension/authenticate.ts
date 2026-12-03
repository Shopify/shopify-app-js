import {BasicParams} from '../../../types';
import {
  respondToBotRequest,
  respondToOptionsRequest,
  getSessionTokenHeader,
  validateSessionToken,
  ensureCORSHeadersFactory,
  getShopFromRequest,
} from '../../helpers';
import {getAdminTokenShop} from '../../admin/helpers/validate-admin-session-token';

import {AuthenticateExtension, ExtensionContext} from './types';

export function authenticateExtensionFactory(
  params: BasicParams,
  requestType: string,
  {adminIssued = false}: {adminIssued?: boolean} = {},
): AuthenticateExtension {
  return async function authenticateExtension(
    request,
    options = {},
  ): Promise<ExtensionContext> {
    const {logger} = params;

    const corsHeaders = options.corsHeaders ?? [];

    respondToBotRequest(params, request);
    respondToOptionsRequest(params, request, corsHeaders);

    const sessionTokenHeader = getSessionTokenHeader(request);

    logger.info(`Authenticating ${requestType} request`, {
      shop: getShopFromRequest(request),
    });

    if (!sessionTokenHeader) {
      logger.debug('Request did not contain a session token', {
        shop: getShopFromRequest(request),
      });
      throw new Response(undefined, {
        status: 401,
        statusText: 'Unauthorized',
      });
    }

    const sessionToken = await validateSessionToken(
      params,
      request,
      sessionTokenHeader,
      {checkAudience: false, retryRequest: false},
    );

    if (adminIssued && !getAdminTokenShop(sessionToken)) {
      logger.debug('Session token was not issued by the shop admin', {
        shop: getShopFromRequest(request),
      });
      throw new Response(undefined, {
        status: 401,
        statusText: 'Unauthorized',
      });
    }

    return {
      sessionToken,
      cors: ensureCORSHeadersFactory(params, request, corsHeaders),
    };
  };
}
