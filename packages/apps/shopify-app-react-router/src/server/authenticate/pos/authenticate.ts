import {BasicParams} from '../../types';
import {authenticateExtensionFactory} from '../public/extension/authenticate';

import type {AuthenticatePOS} from './types';

export function authenticatePOSFactory(params: BasicParams): AuthenticatePOS {
  // POS extensions get session tokens from the shop's admin; checkout and
  // customer account tokens are signed the same way but must not pass here.
  return authenticateExtensionFactory(params, 'pos', {
    adminIssued: true,
  }) as AuthenticatePOS;
}
