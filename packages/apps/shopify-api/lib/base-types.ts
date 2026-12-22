import {FutureFlagOptions} from '../future/flags';
import {ShopifyRestResources} from '../rest/types';

import {AuthScopes} from './auth/scopes';
import {BillingConfig} from './billing/types';
import {Session} from './session/session';
import {
  ApiVersion,
  DomainTransformation,
  GlobalApiVersion,
  LogSeverity,
} from './types';

/**
 * A function used by the library to log events related to Shopify.
 */
export type LogFunction = (severity: LogSeverity, msg: string) => void;

export interface ConfigParams<
  Resources extends ShopifyRestResources = ShopifyRestResources,
  Future extends FutureFlagOptions = FutureFlagOptions,
> {
  /**
   * The API key for your app.
   *
   * Also known as Client ID in your Partner Dashboard.
   */
  apiKey?: string;
  /**
   * The API secret key for your app.
   *
   * Also known as Client Secret in your Partner Dashboard.
   */
  apiSecretKey: string;
  /**
   * Optional expected RFC 9421 `keyid` parameter for webhook signature verification.
   * Defaults to `apiKey` when not specified.
   *
   * Useful for Admin-created shop webhooks (`"shop:<domain>"`) or custom-secret
   * webhooks (`"default"`).
   */
  webhookKeyId?: string;
  /**
   * The scopes your app needs to access the API. Not required if using Shopify managed installation.
   */
  scopes?: string[] | AuthScopes;
  /**
   * The host name of your app.
   */
  hostName: string;
  /**
   * The scheme to use for the app host.
   */
  hostScheme?: 'http' | 'https';
  /**
   * The base URL for Shopify's Global API.
   *
   * Only override this to target a non-production Shopify environment, such as a Spin
   * instance (`https://api.<spin-instance>.shopify.io`).
   *
   * @defaultValue `'https://api.shopify.com'`
   */
  globalApiUrl?: string;

  /**
   * The Global API version to use for Global API requests.
   *
   * @defaultValue `LATEST_GLOBAL_API_VERSION`
   */
  globalApiVersion?: GlobalApiVersion;

  /**
   * The API version to use.
   */
  apiVersion: ApiVersion;
  /**
   * Whether the app is embedded in the Shopify admin.
   */
  isEmbeddedApp: boolean;
  /**
   * Whether the app is a Shopify admin custom store app.
   *
   * @link https://shopify.dev/docs/apps/distribution
   */
  isCustomStoreApp?: boolean;
  /**
   * An app-wide API access token.
   *
   * Only applies to custom apps.
   */
  adminApiAccessToken?: string;
  /**
   * The user agent prefix to use for API requests.
   */
  userAgentPrefix?: string;
  /**
   * An app-wide API access token for the storefront API.
   *
   * Only applies to custom apps.
   */
  privateAppStorefrontAccessToken?: string;
  /**
   * Custom domain transformations for split-domain architectures.
   *
   * Transformations are applied in order. The first matching transformation is used.
   * If no transformation matches, the domain is validated as-is.
   *
   * @example
   * // Simple template-based transformation
   * domainTransformations: [{
   *   match: /^([a-zA-Z0-9][a-zA-Z0-9-_]*)\.my\.shop\.dev$/,
   *   transform: '$1.dev-api.shop.dev'
   * }]
   *
   * @example
   * // Function-based transformation with custom logic
   * domainTransformations: [{
   *   match: /^([^.]+)\.ui\.example\.com$/,
   *   transform: (matches) => {
   *     const shopName = matches[1];
   *     return shopName.startsWith('test-')
   *       ? `${shopName}.api-staging.example.com`
   *       : `${shopName}.api.example.com`;
   *   }
   * }]
   */
  domainTransformations?: DomainTransformation[];
  /**
   * Billing configurations for the app.
   */
  billing?: BillingConfig;
  /**
   * REST resources to access the Admin API.
   *
   * You can import these from `@shopify/shopify-api/rest/admin/*`.
   */
  restResources?: Resources;
  /**
   * Customization options for Shopify logs.
   */
  logger?: {
    /**
     * A custom log function.
     */
    log?: LogFunction;
    /**
     * The minimum severity level to log.
     */
    level?: LogSeverity;
    /**
     * Whether to log HTTP requests.
     */
    httpRequests?: boolean;
    /**
     * Whether to log timestamps.
     */
    timestamps?: boolean;
  };
  /**
   * Future flags to include for this app.
   */
  future?: Future;
  /**
   * Whether to log disabled future flags at startup.
   *
   * @private
   */
  _logDisabledFutureFlags?: boolean;
  /**
   * The path to use for the OAuth session cookie in non-embedded apps.
   *
   * By default the cookie is written with `path: '/'`, making it domain-wide.
   * This means that when a user authenticates multiple shops in separate tabs,
   * each OAuth callback overwrites the previous cookie, causing all tabs to use
   * the most-recently-authenticated shop.
   *
   * Set this to a string or a function returning a string to scope the cookie to
   * a URL path prefix that is unique per shop. The browser will then maintain
   * one cookie per shop and deliver only the matching one per request.
   *
   * **Requirement:** the configured path must match the actual URL structure of
   * your app — e.g. if each shop lives under `/shops/:shop/`, use that prefix.
   * The library cannot derive this automatically.
   *
   * @example
   * // Static path (single-shop apps or apps with no shop-specific routing)
   * cookiePath: '/'
   *
   * @example
   * // Factory function (multi-shop non-embedded apps)
   * cookiePath: (session) => `/shops/${session.shop}/`
   *
   * @defaultValue `'/'`
   */
  cookiePath?: string | ((session: Session) => string);
  /**
   * Whether the app is initialised for local testing.
   */
  isTesting?: boolean;
}

export type ConfigInterface<Params extends ConfigParams = ConfigParams> = Omit<
  Params,
  'restResources' | 'scopes'
> & {
  apiKey: string;
  hostScheme: 'http' | 'https';
  globalApiUrl: string;
  globalApiVersion: GlobalApiVersion;
  scopes?: AuthScopes;
  isCustomStoreApp: boolean;
  billing?: BillingConfig;
  logger: {
    log: LogFunction;
    level: LogSeverity;
    httpRequests: boolean;
    timestamps: boolean;
  };
  future: FutureFlagOptions;
  isTesting?: boolean;
};
