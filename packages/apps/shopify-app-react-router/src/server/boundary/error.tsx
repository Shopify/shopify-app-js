import {APP_BRIDGE_RESPONSE_STATUS_TEXT} from '../authenticate/const';

export function errorBoundary(error: any) {
  if (
    error.constructor.name === 'ErrorResponse' ||
    error.constructor.name === 'ErrorResponseImpl'
  ) {
    // Only the App Bridge pages this package throws are trusted HTML. Any
    // other thrown response may contain user input, so React escapes it.
    if (error.statusText === APP_BRIDGE_RESPONSE_STATUS_TEXT) {
      return <div dangerouslySetInnerHTML={{__html: error.data}} />;
    }

    // HTTP/2 and HTTP/3 have no status text, so an App Bridge page fetched
    // during a client-side navigation doesn't arrive with it. Its scripts
    // wouldn't run there, so its source isn't shown either.
    const isAppBridgePage =
      typeof error.data === 'string' &&
      error.data.trimStart().startsWith('<script data-api-key=');

    return (
      <div>
        {typeof error.data === 'string' && error.data && !isAppBridgePage
          ? error.data
          : 'Handling response'}
      </div>
    );
  }

  throw error;
}
