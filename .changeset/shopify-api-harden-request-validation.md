---
'@shopify/shopify-api': patch
---

Harden request validation:

- `shopify.webhooks.validate`, `shopify.webhooks.process`, `shopify.flow.validate`, and `shopify.fulfillmentService.validate` now reject a request when its body isn't a JSON object that starts with `{`. If any of your webhook subscriptions deliver XML, switch them to JSON before you upgrade.
- `shopify.utils.validateHmac` now rejects an app proxy request when `shop` isn't a valid shop domain, when `logged_in_customer_id` contains anything but digits, and when the request repeats `logged_in_customer_id`, `path_prefix`, `shop`, or `timestamp`, or has more than one place in its query string where those parameters could start. A query parameter of your own whose name ends in one of those names is still accepted unless it sorts where it could be read as that parameter: `customer_timestamp` is accepted, and `start_timestamp`, which sorts between `shop` and `timestamp`, is rejected. Rename a parameter that is rejected. It also now sorts query parameters the way Shopify does, so a request is no longer rejected when a parameter name starts with an upper-case letter, or extends another name with a digit, such as `tag` and `tag2`.
- `shopify.auth.callback` now reads `shop` and `code` from the same query values it checks the HMAC against, and throws `InvalidOAuthError` when the callback repeats a query parameter.
