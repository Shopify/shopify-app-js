import type {BasicParams} from '../../types';

export type AddDocumentResponseHeadersFunction = (
  request: Request,
  headers: Headers,
) => void;

export function addDocumentResponseHeadersFactory(
  params: BasicParams,
): AddDocumentResponseHeadersFunction {
  const {api, config} = params;

  return function (request: Request, headers: Headers) {
    const {searchParams} = new URL(request.url);
    const shop = api.utils.sanitizeShop(searchParams.get('shop')!);

    addDocumentResponseHeaders(headers, config.isEmbeddedApp, shop);
  };
}

export function addDocumentResponseHeaders(
  headers: Headers,
  isEmbeddedApp: boolean,
  shop: string | null | undefined,
) {
  if (shop) {
    headers.set(
      'Link',
      '<https://cdn.shopify.com/shopifycloud/app-bridge.js>; rel="preload"; as="script";',
    );
  }

  if (isEmbeddedApp) {
    // Always restrict framing. Without a valid shop, only the Shopify admin
    // hosts may embed the app, and that is added as a second policy so that a
    // policy the app has already set stays in force.
    const shopSource = shop ? `https://${shop} ` : '';
    const policy = `frame-ancestors ${shopSource}https://admin.shopify.com https://*.spin.dev https://admin.myshopify.io https://admin.shop.dev;`;
    if (shop) {
      headers.set('Content-Security-Policy', policy);
    } else {
      headers.append('Content-Security-Policy', policy);
    }
  } else {
    headers.set('Content-Security-Policy', `frame-ancestors 'none';`);
  }
}
