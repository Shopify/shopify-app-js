import {setAbstractFetchFunc} from '../../../../runtime';
import {nodeLocalhostFetch} from '../../node-localhost-fetch';
import {fetchOverHttp} from '../../utils';

// Use the adapter the package provides
import '../../../node';

// Override the fetch function with one that handles localhost requests differently
// See the implementation of nodeLocalhostFetch for details
setAbstractFetchFunc(fetchOverHttp(nodeLocalhostFetch as any));
