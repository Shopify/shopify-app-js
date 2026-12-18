import {createClient} from 'redis';

import {RedisSessionStorage} from '../redis';

jest.mock('redis', () => ({
  createClient: jest.fn().mockImplementation(() => ({
    isReady: true,
    on: jest.fn(),
    get: jest
      .fn()
      .mockResolvedValue(JSON.stringify({migrateToVersion1_0_1: true})),
  })),
}));

const mockCreateClient = createClient as unknown as jest.Mock;

describe('RedisSessionStorage TLS', () => {
  beforeEach(() => {
    mockCreateClient.mockClear();
  });

  it('connects over TLS with a URL that withCredentials builds', async () => {
    const storage = RedisSessionStorage.withCredentials(
      'redis.example.com:6380',
      1,
      'shop&fy',
      'passify#$',
      {},
    );

    await expect(storage.ready).resolves.toBeUndefined();
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockCreateClient.mock.calls[0][0].url).toBe(
      'rediss://shop%26fy:passify%23%24@redis.example.com:6380/1',
    );
  });

  it.each([
    'redis://user:pass@redis.example.com/1',
    'rediss://user:pass@redis.example.com/1',
  ])('connects to %s as given when passed to the constructor', async (url) => {
    const storage = new RedisSessionStorage(url);

    await expect(storage.ready).resolves.toBeUndefined();
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockCreateClient.mock.calls[0][0].url).toBe(url);
  });
});
