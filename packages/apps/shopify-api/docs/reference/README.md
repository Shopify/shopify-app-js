# Library reference

This section of the documentation provides thorough details on the parameters and response formats for each of the main components exported by the library.

## [shopifyApi](./shopifyApi.md)

| Property                            | Description                                                                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| config                              | The options used to set up the object, containing the parameters of this function.                                                                      |
| [auth](./auth/README.md)            | Object containing functions to authenticate with Shopify APIs.                                                                                          |
| [appEvents](./app-events/README.md) | Object containing functions to send App Events to Shopify.                                                                                              |
| [clients](./clients/README.md)      | Object containing clients to access Shopify APIs.                                                                                                       |
| [session](./session/README.md)      | Object containing functions to manage Shopify sessions.                                                                                                 |
| [webhooks](./webhooks/README.md)    | Object containing functions to configure and handle Shopify webhooks.                                                                                   |
| [billing](./billing/README.md)      | Object containing functions to enable apps to bill merchants.                                                                                           |
| [utils](./utils/README.md)          | Object containing general functions to help build apps.                                                                                                 |
| [rest](../guides/rest-resources.md) | Object containing OO representations of the Admin REST API. See the [API reference documentation](https://shopify.dev/docs/api/admin-rest) for details. |

## Optional imports

These are also exported from the package root, for code that does not have a `shopifyApi` object.

| Import                                                        | Description                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [createClientAssertion](./auth/createClientAssertion.md)      | Signs a JWT client assertion for the client credentials grant, using a private key your app owns. |

[Back to main page](../../README.md)
